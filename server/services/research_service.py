from datetime import datetime, timezone

from fastapi import HTTPException
from psycopg.types.json import Jsonb

import config
from services.chat_service import require_workspace
from src.utils import research_model
from src.utils.db import get_query
from uuid import UUID

def lock_run(conn, run_id):
    acquired = conn.execute(get_query('chat/lock_conversation.sql'), (f'meridian:research:{run_id}',)).fetchone()['acquired']
    if not acquired:
        raise HTTPException(409, 'This research plan is being updated. Please wait and try again.')

def get_run(conn, user_id, workspace_id, run_id):
    require_workspace(conn, user_id, workspace_id)
    row = conn.execute(get_query('research/get.sql'), (run_id, workspace_id, user_id)).fetchone()
    if row is None:
        raise HTTPException(404, 'Research plan not found.')
    evidence = row.get('evidence', [])
    ids = [UUID(source['chunk_id']) for source in evidence if source['kind'] == 'workspace']
    if ids:
        live = conn.execute(get_query('chat/citation_sources.sql'), (ids, workspace_id, user_id)).fetchall()
        content = {str(source['id']): source['content'] for source in live}
        row['evidence'] = [{**source, 'available': source['chunk_id'] in content,
                            'excerpt': content.get(source['chunk_id'], '')[:4000]} if source['kind'] == 'workspace'
                           else source for source in evidence]
    return row

def list_runs(conn, user_id, workspace_id):
    require_workspace(conn, user_id, workspace_id)
    return conn.execute(get_query('research/list.sql'), (workspace_id, user_id)).fetchall()

def create_run(conn, user_id, workspace_id, body):
    with conn.transaction():
        require_workspace(conn, user_id, workspace_id)
        lock_run(conn, body.id)
        existing = conn.execute(get_query('research/get.sql'), (body.id, workspace_id, user_id)).fetchone()
        if existing:
            if existing['question'] != body.question or existing['source_mode'] != body.source_mode:
                raise HTTPException(409, 'This request ID was used for another research question.')
            return existing
        if conn.execute(get_query('research/id_exists.sql'), (body.id,)).fetchone():
            raise HTTPException(409, 'Research request could not be created. Start a new request.')
        sources = []
        if body.source_mode != 'external':
            sources = conn.execute(get_query('research/sources.sql'), (workspace_id, user_id)).fetchall()
            if not sources:
                raise HTTPException(409, 'Attach documents to this workspace, or choose external sources.')
        plan = research_model.generate_plan(body.question, body.source_mode, len(sources))
        snapshot = [{'id': str(source['id']), 'name': source['name']} for source in sources]
        return conn.execute(get_query('research/create.sql'), (body.id, workspace_id, user_id,
            body.question, body.source_mode, Jsonb(snapshot), Jsonb(plan.model_dump()), config.VERTEX_CHAT_MODEL)).fetchone()

def review_run(conn, user_id, workspace_id, run_id, body, *, approve=False):
    with conn.transaction():
        require_workspace(conn, user_id, workspace_id)
        lock_run(conn, run_id)
        run = get_run(conn, user_id, workspace_id, run_id)
        plan = body.plan.model_dump()
        if run['status'] == 'approved':
            if approve and plan == run['plan'] and body.revision in (run['revision'], run['revision'] - 1):
                return run
            raise HTTPException(409, 'Approved plans are locked. Create a new research plan to change the scope.')
        if run['revision'] != body.revision:
            raise HTTPException(409, 'This plan changed in another session. Reopen it before saving or approving.')
        if approve and run['source_mode'] != 'external':
            sources = conn.execute(get_query('research/sources.sql'), (workspace_id, user_id)).fetchall()
            current = {str(source['id']): source for source in sources}
            selected = [current.get(source['id']) for source in run['source_documents']]
            if not all(selected):
                raise HTTPException(409, 'A selected document is no longer attached. Generate a new plan with the current sources.')
            if any(source['processing_status'] != 'ready' for source in selected):
                raise HTTPException(409, 'Wait until all selected documents are ready for chat before approving this plan.')
        return conn.execute(get_query('research/update.sql'), (Jsonb(plan), 'approved' if approve else 'awaiting_approval',
            datetime.now(timezone.utc) if approve else None, run_id, workspace_id, user_id, body.revision)).fetchone()
