import re
import math
from uuid import UUID

from fastapi import HTTPException
from psycopg.types.json import Jsonb

import config
from schemas.chat import ChatQuestion, GroundedAnswer
from src.utils import chat_model
from src.utils.db import get_query

NO_EVIDENCE = "I couldn't find enough information in this workspace's documents to answer that question. Try a more specific question or attach another source."

def require_workspace(conn, user_id, workspace_id):
    if conn.execute(get_query('chat/check_workspace.sql'), (workspace_id, user_id)).fetchone() is None:
        raise HTTPException(404, 'Workspace not found.')

def readiness(conn, user_id, workspace_id):
    require_workspace(conn, user_id, workspace_id)
    return conn.execute(get_query('chat/readiness.sql'), (workspace_id, user_id)).fetchone()

def list_conversations(conn, user_id, workspace_id):
    require_workspace(conn, user_id, workspace_id)
    return conn.execute(get_query('chat/list_conversations.sql'), (workspace_id, user_id)).fetchall()

def delete_conversation(conn, user_id, workspace_id, conversation_id):
    with conn.transaction():
        require_workspace(conn, user_id, workspace_id)
        acquired = conn.execute(get_query('chat/lock_conversation.sql'),
                                (f'meridian:chat:{conversation_id}',)).fetchone()['acquired']
        if not acquired:
            raise HTTPException(409, 'This conversation is generating an answer. Please wait and try again.')
        deleted = conn.execute(get_query('chat/delete_conversation.sql'),
                               (conversation_id, workspace_id, user_id)).fetchone()
        if deleted is None:
            raise HTTPException(404, 'Conversation not found.')

def conversation_payload(conn, user_id, workspace_id, conversation_id):
    conversation = conn.execute(get_query('chat/get_conversation.sql'), (conversation_id, workspace_id, user_id)).fetchone()
    if conversation is None:
        raise HTTPException(404, 'Conversation not found.')
    messages = conn.execute(get_query('chat/messages.sql'), (conversation_id,)).fetchall()
    chunk_ids = list({UUID(citation['chunk_id']) for message in messages for citation in message['citations']})
    live_sources = {}
    if chunk_ids:
        rows = conn.execute(get_query('chat/citation_sources.sql'), (chunk_ids, workspace_id, user_id)).fetchall()
        live_sources = {str(row['id']): row['content'] for row in rows}
    for message in messages:
        message['citations'] = [{**citation, 'available': citation['chunk_id'] in live_sources,
                                 'excerpt': live_sources.get(citation['chunk_id'], '')} for citation in message['citations']]
    return {**conversation, 'messages': messages}

def get_conversation(conn, user_id, workspace_id, conversation_id):
    with conn.transaction():
        require_workspace(conn, user_id, workspace_id)
        return conversation_payload(conn, user_id, workspace_id, conversation_id)

def retrieve(conn, user_id, workspace_id, question, previous_questions):
    if not 1 <= config.CHAT_TOP_K <= 12 or not 0 <= config.CHAT_MIN_SIMILARITY <= 1 or config.CHAT_CONTEXT_CHARS < 1000:
        raise HTTPException(503, 'Chat retrieval is not configured correctly.')
    vector = chat_model.embed_question(question, previous_questions)
    vector_literal = '[' + ','.join(str(value) for value in vector) + ']'
    rows = conn.execute(get_query('rag/search_chunks.sql'),
                        (workspace_id, user_id, vector_literal, vector_literal, config.CHAT_TOP_K)).fetchall()
    selected = []
    remaining = config.CHAT_CONTEXT_CHARS
    for row in rows:
        if not math.isfinite(row['similarity']) or row['similarity'] < config.CHAT_MIN_SIMILARITY or remaining <= 0:
            continue
        content = row['content'][:remaining]
        if content.strip():
            selected.append({**row, 'content': content})
            remaining -= len(content)
    return selected


def grounded_response(answer: GroundedAnswer, sources: list[dict]):
    if not answer.sufficient_evidence:
        return NO_EVIDENCE, [], 'insufficient_evidence'
    if not answer.parts:
        raise HTTPException(502, 'The answer had no verifiable sources. Please try again.')
    paragraphs = []
    used = []
    for part in answer.parts:
        ids = list(dict.fromkeys(part.source_ids))
        text = re.sub(r'\[\d+\]', '', part.text).replace('\x00', '').strip()
        if not text or not ids or any(source_id < 1 or source_id > len(sources) for source_id in ids):
            raise HTTPException(502, 'The answer had an invalid source reference. Please try again.')
        paragraphs.append(text + ' ' + ''.join(f'[{source_id}]' for source_id in ids))
        used.extend(source_id for source_id in ids if source_id not in used)
    content = '\n\n'.join(paragraphs)
    if len(content) > 18000:
        raise HTTPException(502, 'The answer was too long. Please ask a more specific question.')
    citations = []
    for source_id in used:
        source = sources[source_id - 1]
        citations.append({
            'source_id': source_id, 'chunk_id': str(source['chunk_id']),
            'document_id': str(source['document_id']), 'document_name': source['document_name'],
            'page_number': source['page_number'], 'chunk_index': source['chunk_index'],
        })
    return content, citations, 'answered'


def answer_question(conn, user_id, workspace_id, body: ChatQuestion):
    with conn.transaction():
        require_workspace(conn, user_id, workspace_id)
        acquired = conn.execute(get_query('chat/lock_conversation.sql'), (f'meridian:chat:{body.conversation_id}',)).fetchone()['acquired']
        if not acquired:
            raise HTTPException(409, 'This conversation is already generating an answer. Please wait and retry.')
        title = re.sub(r'\s+', ' ', body.question)[:90]
        conn.execute(get_query('chat/create_conversation.sql'), (body.conversation_id, workspace_id, user_id, title))
        if conn.execute(get_query('chat/get_conversation.sql'), (body.conversation_id, workspace_id, user_id)).fetchone() is None:
            raise HTTPException(404, 'Conversation not found.')
        prior_request = conn.execute(get_query('chat/find_request.sql'), (body.conversation_id, body.request_id)).fetchone()
        if prior_request:
            if prior_request['content'] != body.question:
                raise HTTPException(409, 'This request ID was already used for a different question.')
            result = conversation_payload(conn, user_id, workspace_id, body.conversation_id)
        else:
            recent = conn.execute(get_query('chat/recent_questions.sql'), (body.conversation_id,)).fetchall()
            previous_questions = [row['content'][:1000] for row in reversed(recent)]
            status = readiness(conn, user_id, workspace_id)
            citations = []
            model = None
            if not status['attached']:
                content, answer_status = 'Attach documents to this workspace, then ask a question about them.', 'no_documents'
            elif not status['ready']:
                content, answer_status = "Your workspace documents aren't ready to search yet. Wait for processing to finish, then try again.", 'processing'
            else:
                sources = retrieve(conn, user_id, workspace_id, body.question, previous_questions)
                if not sources:
                    content, answer_status = NO_EVIDENCE, 'insufficient_evidence'
                else:
                    generated = chat_model.generate_answer(body.question, previous_questions, sources)
                    content, citations, answer_status = grounded_response(generated, sources)
                    model = config.VERTEX_CHAT_MODEL
                    # Recheck all passages sent to the model before publishing.
                    # Concurrent detach, delete, or reindex requires a fresh answer.
                    ids = [source['chunk_id'] for source in sources]
                    live = conn.execute(get_query('chat/lock_sources.sql'), (ids, workspace_id, user_id)).fetchall()
                    if {row['id'] for row in live} != set(ids):
                        raise HTTPException(409, 'Workspace sources changed while answering. Please send your question again.')
            conn.execute(get_query('chat/insert_message.sql'),
                         (body.conversation_id, body.request_id, 'user', body.question, Jsonb([]), None, None))
            conn.execute(get_query('chat/insert_message.sql'),
                         (body.conversation_id, body.request_id, 'assistant', content, Jsonb(citations), answer_status, model))
            conn.execute(get_query('chat/touch_conversation.sql'), (body.conversation_id,))
            result = conversation_payload(conn, user_id, workspace_id, body.conversation_id)
    return result
