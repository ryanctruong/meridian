import re

from fastapi import HTTPException

import config
from services import rag_service
from src.utils import gcs
from src.utils.db import get_query

OBJECT_PATH = re.compile(r'users/[0-9a-f-]{36}/documents/[0-9a-f]{64}/original')

def process_storage_notification(conn, attributes: dict[str, str]):
    if attributes.get('eventType') != 'OBJECT_FINALIZE':
        return {'processed': False, 'reason': 'ignored_event'}
    bucket = attributes.get('bucketId')
    key = attributes.get('objectId', '')
    if bucket != config.GCS_DOCUMENTS_BUCKET or not OBJECT_PATH.fullmatch(key):
        return {'processed': False, 'reason': 'ignored_object'}
    try:
        generation = int(attributes['objectGeneration'])
        if generation < 1:
            raise ValueError()
    except (KeyError, ValueError):
        raise HTTPException(400, 'Invalid object generation.') from None

    document = conn.execute(get_query('rag/find_storage_event.sql'), (bucket, key, generation)).fetchone()
    if document is None:
        # OBJECT_FINALIZE can precede the upload API's DB commit. Acknowledge
        # only deleted generations; retry an existing object until its row is visible.
        if not gcs.exists(bucket, key, generation):
            return {'processed': False, 'reason': 'deleted_object'}
        raise HTTPException(503, 'Document registration is not visible yet. Retry this event.')
    if document['document_status'] != 'ready':
        return {'processed': False, 'reason': 'deleting_document'}
    if document['status'] == 'ready':
        return {'processed': False, 'reason': 'already_indexed'}
    if document['status'] == 'failed' and document['attempts'] >= config.RAG_MAX_ATTEMPTS:
        return {'processed': False, 'reason': 'attempts_exhausted'}
    try:
        processed = rag_service.process_next_document(conn, document['document_id'])
    except Exception:
        # Internal failures are recorded by rag_service; Pub/Sub gets a retryable
        # response without database/provider details in the HTTP response.
        raise HTTPException(503, 'Document processing failed. Retry this event.') from None
    if processed:
        return {'processed': True}
    state = conn.execute(get_query('rag/processing_status.sql'), (document['document_id'],)).fetchone()
    if state is None or state['status'] == 'ready' or (state['status'] == 'failed' and state['attempts'] >= config.RAG_MAX_ATTEMPTS):
        return {'processed': False, 'reason': 'finished'}
    raise HTTPException(503, 'Document is leased or waiting for its next attempt. Retry this event.')
