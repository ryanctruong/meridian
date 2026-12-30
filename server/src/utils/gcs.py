from functools import lru_cache
import logging
from tempfile import SpooledTemporaryFile

from fastapi import HTTPException
from google.api_core.exceptions import GoogleAPIError, NotFound, PreconditionFailed
from google.auth.exceptions import GoogleAuthError
from google.cloud import storage
from requests.exceptions import RequestException

import config

logger = logging.getLogger(__name__)
STORAGE_ERRORS = (GoogleAPIError, GoogleAuthError, RequestException)

@lru_cache
def storage_client():
    return storage.Client(project=config.GCP_PROJECT_ID)

def configured_bucket() -> str:
    if not config.GCS_DOCUMENTS_BUCKET:
        raise HTTPException(503, 'Document storage is not configured.')
    return config.GCS_DOCUMENTS_BUCKET

def unavailable(error):
    logger.error('Document storage error: %s', type(error).__name__)
    return HTTPException(503, 'Document storage is temporarily unavailable. Please try again.')

def upload(file, owner_id, metadata: dict, object_key: str) -> int:
    try:
        blob = storage_client().bucket(configured_bucket()).blob(object_key)
        blob.metadata = {'content_hash': metadata['content_hash'], 'owner_id': str(owner_id)}
        blob.cache_control = 'private, no-store'
        try:
            blob.upload_from_file(
                file, rewind=True, size=metadata['size_bytes'], content_type=metadata['mime_type'],
                if_generation_match=0, timeout=60, checksum='crc32c',
            )
        except PreconditionFailed:
            # A previous request may have uploaded successfully but failed to
            # commit its DB transaction. Reuse that immutable object on retry.
            blob.reload(timeout=30)
            if (blob.metadata or {}).get('content_hash') != metadata['content_hash'] or (
                (blob.metadata or {}).get('owner_id') != str(owner_id)
                or blob.size != metadata['size_bytes']
            ):
                raise HTTPException(503, 'Stored document could not be verified. Contact support.')
        return int(blob.generation)
    except STORAGE_ERRORS as error:
        raise unavailable(error) from None

def download(document: dict):
    stream = SpooledTemporaryFile(max_size=1024 * 1024)
    try:
        blob = storage_client().bucket(document['bucket']).blob(
            document['object_key'], generation=document['storage_generation'],
        )
        blob.download_to_file(stream, if_generation_match=document['storage_generation'], timeout=60)
        if stream.tell() != document['size_bytes'] or stream.tell() > config.MAX_DOCUMENT_SIZE:
            raise HTTPException(503, 'Stored document size could not be verified.')
        stream.seek(0)
        return stream
    except BaseException as error:
        stream.close()
        if isinstance(error, STORAGE_ERRORS):
            raise unavailable(error) from None
        raise

def delete(document: dict):
    try:
        blob = storage_client().bucket(document['bucket']).blob(
            document['object_key'], generation=document['storage_generation'],
        )
        blob.delete(if_generation_match=document['storage_generation'], timeout=60)
    except NotFound:
        pass
    except STORAGE_ERRORS as error:
        raise unavailable(error) from None


def exists(bucket: str, object_key: str, generation: int) -> bool:
    try:
        return storage_client().bucket(bucket).blob(object_key, generation=generation).exists(timeout=20)
    except STORAGE_ERRORS as error:
        raise unavailable(error) from None
