import secrets

from fastapi import APIRouter, Depends, Header, HTTPException

import config
from services import rag_service
from src.dependencies import get_db

rag_worker_router = APIRouter(prefix='/internal/rag')

def require_worker_token(token: str | None = Header(default=None, alias='X-RAG-Worker-Token')):
    if not config.RAG_WORKER_TOKEN:
        raise HTTPException(503, 'RAG worker is not configured.')
    if token is None or not secrets.compare_digest(token, config.RAG_WORKER_TOKEN):
        raise HTTPException(401, 'Invalid RAG worker credentials.')

@rag_worker_router.post('/process', status_code=200)
def process_document(
    _: None = Depends(require_worker_token),
    conn=Depends(get_db),
):
    processed = rag_service.process_next_document(conn)
    return {'processed': processed}
