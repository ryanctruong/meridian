import logging
import math
import re
import time
from datetime import datetime, timezone
from uuid import UUID, uuid4

from fastapi import HTTPException
from psycopg.types.json import Jsonb

import config
from services import research_service
from src.utils import chat_model, research_model, research_search
from src.utils.db import get_query
from src.utils.research_errors import ResearchExecutionError, ResearchLeaseLost

logger = logging.getLogger(__name__)

def check_sources(conn, run):
    if run['source_mode'] == 'external':
        return
    sources = conn.execute(get_query('research/sources.sql'), (run['workspace_id'], run['owner_id'])).fetchall()
    current = {str(source['id']): source for source in sources}
    chosen = [current.get(str(source['id'])) for source in run['source_documents']]
    if not chosen or not all(chosen):
        raise ResearchExecutionError('A selected document is no longer attached. Restore the selected sources or create a new research plan.')
    if any(source['processing_status'] != 'ready' for source in chosen):
        raise ResearchExecutionError('A selected document is not ready. Wait for document processing to finish before retrying.')

def start_run(conn, user_id, workspace_id, run_id, body, *, retry=False):
    with conn.transaction():
        research_service.lock_run(conn, run_id)
        run = research_service.get_run(conn, user_id, workspace_id, run_id)
        if run['status'] != 'approved' or run['revision'] != body.revision:
            raise HTTPException(409, 'Approve the current plan before starting research.')
        if run['execution_id'] == body.execution_id or run['execution_status'] in ('queued', 'running', 'completed'):
            return run
        allowed = ('failed', 'cancelled') if retry else ('idle',)
        if run['execution_status'] not in allowed:
            raise HTTPException(409, 'Use Retry research for a failed or cancelled investigation.')
        if run['attempts'] >= config.RESEARCH_MAX_ATTEMPTS:
            raise HTTPException(409, 'This investigation reached its attempt limit. Create a new research plan to try again.')
        if run['source_mode'] != 'workspace':
            if not body.allow_external_search:
                raise HTTPException(400, 'Review and allow external searches before starting research.')
            if not config.TAVILY_API_KEY:
                raise HTTPException(503, 'External search is not configured. Add TAVILY_API_KEY to server/.env and restart the API and research worker.')
        if not config.GCP_PROJECT_ID:
            raise HTTPException(503, 'Research model access is not configured.')
        try:
            check_sources(conn, run)
        except ResearchExecutionError as error:
            raise HTTPException(409, str(error)) from None
        research_service.lock_run(conn, f'quota:{user_id}')
        if conn.execute(get_query('research/active_count.sql'), (user_id,)).fetchone()['count'] >= 2:
            raise HTTPException(409, 'Two investigations are already queued or running. Wait or cancel one before starting another.')
        return conn.execute(get_query('research/start.sql'), (body.execution_id, body.allow_external_search,
            run_id, user_id, workspace_id)).fetchone()

def cancel_run(conn, user_id, workspace_id, run_id):
    with conn.transaction():
        research_service.lock_run(conn, run_id)
        run = research_service.get_run(conn, user_id, workspace_id, run_id)
        if run['execution_status'] == 'cancelled':
            return run
        cancelled = conn.execute(get_query('research/cancel.sql'), (run_id, user_id, workspace_id)).fetchone()
        if cancelled is None:
            raise HTTPException(409, 'Only queued or running investigations can be cancelled.')
        return cancelled

def workspace_evidence(conn, run, subquestion):
    selected = [UUID(str(source['id'])) for source in run['source_documents']]
    vector = chat_model.embed_question(subquestion, [])
    literal = '[' + ','.join(str(value) for value in vector) + ']'
    rows = conn.execute(get_query('research/search_chunks.sql'),
                        (run['workspace_id'], run['owner_id'], selected, literal, literal)).fetchall()
    return [{'kind': 'workspace', 'title': row['document_name'], 'chunk_id': str(row['chunk_id']),
             'document_id': str(row['document_id']), 'page_number': row['page_number'],
             'chunk_index': row['chunk_index'], 'excerpt': row['content'][:4000], 'evidence_type': 'document_chunk'}
            for row in rows if math.isfinite(row['similarity']) and row['similarity'] >= config.CHAT_MIN_SIMILARITY]

def validate_report(report, sources, mode):
    data = report.model_dump()
    allowed = {source['source_id'] for source in sources}
    used = set()
    for paragraph in data['summary'] + [p for section in data['sections'] for p in section['paragraphs']]:
        ids = list(dict.fromkeys(paragraph['source_ids']))
        if not ids or any(source_id not in allowed for source_id in ids):
            raise ResearchExecutionError('The report contained an invalid source reference. Please retry the investigation.')
        paragraph['source_ids'] = ids
        paragraph['text'] = re.sub(r'\[\d+\]', '', paragraph['text']).strip()
        if not paragraph['text']:
            raise ResearchExecutionError('The report contained an empty finding. Please retry the investigation.')
        used.update(ids)
    kinds = {source['kind'] for source in sources if source['source_id'] in used}
    if mode == 'combined' and kinds != {'workspace', 'external'}:
        raise ResearchExecutionError('The report did not substantiate findings with both workspace and external evidence. Try a more focused plan.')
    if len(str(data)) > 65000:
        raise ResearchExecutionError('The generated report was too long. Try a more focused plan.')
    return data

def process_next_research(conn):
    with conn.transaction():
        conn.execute(get_query('research/expire.sql'), (config.RESEARCH_MAX_ATTEMPTS,))
        run = conn.execute(get_query('research/claim.sql'),
            (config.RESEARCH_MAX_ATTEMPTS, uuid4(), config.RESEARCH_LEASE_SECONDS)).fetchone()
    if run is None:
        return False
    deadline = time.monotonic() + config.RESEARCH_TIMEOUT_SECONDS

    def progress(step, message):
        if time.monotonic() >= deadline:
            raise ResearchExecutionError('The investigation reached its time limit. Please narrow the plan before trying again.')
        if conn.execute(get_query('research/progress.sql'),
            (step, message, config.RESEARCH_LEASE_SECONDS, run['id'], run['lease_token'])).fetchone() is None:
            raise ResearchLeaseLost()

    try:
        with conn.transaction():
            check_sources(conn, run)
        if run['source_mode'] != 'workspace' and not run['external_search_consent']:
            raise ResearchExecutionError('External searches require your permission before research can start.')
        evidence = []
        seen = set()
        remaining = config.RESEARCH_CONTEXT_CHARS
        kind_counts = {'external': 0, 'workspace': 0}
        steps = run['plan']['steps'][:6]
        now = datetime.now(timezone.utc).isoformat()
        for index, step in enumerate(steps):
            progress(index, f'Gathering evidence for step {index + 1} of {len(steps)}')
            found = []
            if run['source_mode'] != 'workspace':
                found.extend(research_search.search_external(run['question'], step['question']))
                progress(index, f'Reading external evidence for step {index + 1}')
            if run['source_mode'] != 'external':
                found.extend(workspace_evidence(conn, run, step['question']))
                progress(index, f'Reading workspace evidence for step {index + 1}')
            for source in found:
                key = (source['kind'], source.get('url') or source.get('chunk_id'))
                quota = config.RESEARCH_MAX_SOURCES // 2 if run['source_mode'] == 'combined' else config.RESEARCH_MAX_SOURCES
                used_for_kind = sum(len(item['excerpt']) for item in evidence if item['kind'] == source['kind'])
                budget = min(remaining, config.RESEARCH_CONTEXT_CHARS // 2 - used_for_kind) if run['source_mode'] == 'combined' else remaining
                if key in seen or len(evidence) >= config.RESEARCH_MAX_SOURCES or kind_counts[source['kind']] >= quota or budget < 100:
                    continue
                source['excerpt'] = source['excerpt'][:budget]
                if not source['excerpt'].strip():
                    continue
                seen.add(key)
                source.update(source_id=len(evidence) + 1, accessed_at=now)
                evidence.append(source)
                kind_counts[source['kind']] += 1
                remaining -= len(source['excerpt'])
        expected = {'workspace', 'external'} if run['source_mode'] == 'combined' else {run['source_mode']}
        if {source['kind'] for source in evidence} != expected:
            raise ResearchExecutionError('Not enough relevant evidence was found for the selected source scope. Try a more specific question or different sources.')
        progress(len(steps), 'Writing and validating the cited report')
        report = validate_report(research_model.generate_report(run, evidence), evidence, run['source_mode'])
        progress(len(steps), 'Checking source access before publishing')
        with conn.transaction():
            if conn.execute(get_query('research/own_execution.sql'), (run['id'], run['lease_token'])).fetchone() is None:
                raise ResearchLeaseLost()
            check_sources(conn, run)
            ids = [UUID(source['chunk_id']) for source in evidence if source['kind'] == 'workspace']
            if ids:
                live = conn.execute(get_query('research/lock_sources.sql'), (ids, run['workspace_id'], run['owner_id'])).fetchall()
                if {row['id'] for row in live} != set(ids):
                    raise ResearchExecutionError('Workspace passages changed during research. Please retry using the current sources.')
            stored = [{key: value for key, value in source.items() if key != 'excerpt' or source['kind'] == 'external'} for source in evidence]
            conn.execute(get_query('research/complete.sql'), (Jsonb(report), Jsonb(stored), config.VERTEX_CHAT_MODEL,
                len(steps), run['id'], run['lease_token']))
    except ResearchLeaseLost:
        logger.info('Research execution stopped or reclaimed: %s', run['id'])
    except Exception as error:
        message = str(error) if isinstance(error, ResearchExecutionError) else 'Research could not finish. Check the provider configuration and retry.'
        logger.error('Research execution failed: %s (%s)', run['id'], type(error).__name__)
        conn.execute(get_query('research/fail.sql'), (message, run['id'], run['lease_token']))
    return True
