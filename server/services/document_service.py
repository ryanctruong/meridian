from uuid import UUID, uuid4

from fastapi import HTTPException, UploadFile

from src.utils import gcs
from src.utils.db import get_query
from src.utils.document_files import inspect_upload

def lock_account(conn, user_id: UUID):
    conn.execute(get_query('documents/lock_account.sql'), (f'meridian:documents:{user_id}',))

def require_workspace(conn, user_id: UUID, workspace_id: UUID):
    if conn.execute(get_query('workspace_documents/check_workspace.sql'), (workspace_id, user_id)).fetchone() is None:
        raise HTTPException(404, 'Workspace not found.')

def get_document(conn, user_id: UUID, document_id: UUID, *, ready_only=False):
    document = conn.execute(get_query('documents/get.sql'), (document_id, user_id)).fetchone()
    if document is None:
        raise HTTPException(404, 'Document not found.')
    if ready_only and document['status'] != 'ready':
        raise HTTPException(409, 'This document is being deleted. Retry its deletion from your library.')
    return document

def public_document(conn, user_id: UUID, document_id: UUID):
    document = get_document(conn, user_id, document_id)
    links = conn.execute(get_query('workspace_documents/list_for_document.sql'), (document_id, user_id)).fetchall()
    document['workspace_ids'] = [link['workspace_id'] for link in links]
    return document

def list_documents(conn, user_id: UUID):
    return conn.execute(get_query('documents/list.sql'), (user_id,)).fetchall()

def retry_processing(conn, user_id: UUID, document_id: UUID):
    with conn.transaction():
        lock_account(conn, user_id)
        get_document(conn, user_id, document_id, ready_only=True)
        retried = conn.execute(get_query('documents/retry_processing.sql'), (document_id, user_id)).fetchone()
        if retried is None:
            raise HTTPException(409, 'Only failed documents can be retried. Refresh to see the latest status.')
        return public_document(conn, user_id, document_id)

def upload_document(conn, user_id: UUID, file: UploadFile, workspace_id: UUID | None):
    # Check workspace access before inspecting content or contacting GCS.
    if workspace_id is not None:
        require_workspace(conn, user_id, workspace_id)
    metadata = inspect_upload(file)
    with conn.transaction():
        lock_account(conn, user_id)
        if workspace_id is not None:
            require_workspace(conn, user_id, workspace_id)
        existing = conn.execute(
            get_query('documents/find_by_hash.sql'), (user_id, metadata['content_hash']),
        ).fetchone()
        if existing:
            document_id = existing['id']
            get_document(conn, user_id, document_id, ready_only=True)
        else:
            bucket = gcs.configured_bucket()
            document_id = uuid4()
            # Hash-addressed per-account keys make upload retries recoverable
            # without overwriting an existing object or sharing across users.
            object_key = f'users/{user_id}/documents/{metadata["content_hash"]}/original'
            generation = gcs.upload(file.file, user_id, metadata, object_key)
            conn.execute(get_query('documents/create.sql'), (
                document_id, user_id, metadata['name'], metadata['content_hash'], metadata['size_bytes'],
                metadata['mime_type'], bucket, object_key, generation,
            ))
        if workspace_id is not None:
            conn.execute(get_query('workspace_documents/attach.sql'), (workspace_id, document_id, user_id))
        result = public_document(conn, user_id, document_id)
    return {'document': result, 'reused': existing is not None}

def attach_document(conn, user_id: UUID, workspace_id: UUID, document_id: UUID):
    with conn.transaction():
        lock_account(conn, user_id)
        require_workspace(conn, user_id, workspace_id)
        get_document(conn, user_id, document_id, ready_only=True)
        conn.execute(get_query('workspace_documents/attach.sql'), (workspace_id, document_id, user_id))
        return public_document(conn, user_id, document_id)

def detach_document(conn, user_id: UUID, workspace_id: UUID, document_id: UUID):
    with conn.transaction():
        lock_account(conn, user_id)
        require_workspace(conn, user_id, workspace_id)
        get_document(conn, user_id, document_id)
        conn.execute(get_query('workspace_documents/detach.sql'), (workspace_id, document_id, user_id))
        return public_document(conn, user_id, document_id)

def delete_document(conn, user_id: UUID, document_id: UUID):
    # Commit deletion intent before contacting GCS. If either system fails,
    # the record remains retryable instead of pointing to a missing ready file.
    with conn.transaction():
        lock_account(conn, user_id)
        document = get_document(conn, user_id, document_id)
        conn.execute(get_query('documents/mark_deleting.sql'), (document_id, user_id))
    gcs.delete(document)
    with conn.transaction():
        lock_account(conn, user_id)
        conn.execute(get_query('documents/delete.sql'), (document_id, user_id))
