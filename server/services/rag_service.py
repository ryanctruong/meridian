import logging
import re
from functools import lru_cache
from uuid import uuid4

import vertexai
from docx import Document as DocxDocument
from pypdf import PdfReader
from vertexai.language_models import TextEmbeddingInput, TextEmbeddingModel

import config
from src.utils import gcs
from src.utils.db import get_query

logger = logging.getLogger(__name__)

@lru_cache
def embedding_model():
    vertexai.init(project=config.GCP_PROJECT_ID, location=config.VERTEX_AI_LOCATION)
    return TextEmbeddingModel.from_pretrained(config.VERTEX_EMBEDDING_MODEL)

def _clean(text: str) -> str:
    return re.sub(r'\s+', ' ', text).strip()

def _chunks(text: str, page_number: int | None):
    text = _clean(text)
    if not text:
        return
    start = 0
    while start < len(text):
        end = min(start + config.RAG_CHUNK_SIZE, len(text))
        if end < len(text):
            boundary = text.rfind(' ', start, end)
            if boundary > start:
                end = boundary
        chunk = text[start:end].strip()
        if chunk:
            yield chunk, page_number
        if end >= len(text):
            break
        next_start = max(end - config.RAG_CHUNK_OVERLAP, start + 1)
        start = next_start

def extract_pages(stream, mime_type: str):
    if mime_type == 'application/pdf':
        return [(page.extract_text() or '', index + 1) for index, page in enumerate(PdfReader(stream).pages)]
    if mime_type == 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        document = DocxDocument(stream)
        return [('\n'.join(paragraph.text for paragraph in document.paragraphs), None)]
    return [(stream.read().decode('utf-8'), None)]

def build_chunks(stream, mime_type: str):
    chunks = []
    for text, page_number in extract_pages(stream, mime_type):
        chunks.extend(_chunks(text, page_number))
    return chunks

def embed_chunks(chunks: list[str], heartbeat=None) -> list[list[float]]:
    model = embedding_model()
    embeddings = []
    for start in range(0, len(chunks), 20):
        if heartbeat:
            heartbeat()
        inputs = [
            TextEmbeddingInput(text=text, task_type='RETRIEVAL_DOCUMENT')
            for text in chunks[start:start + 20]
        ]
        embeddings.extend(item.values for item in model.get_embeddings(inputs))
    return embeddings

def _vector_literal(values: list[float]) -> str:
    return '[' + ','.join(str(value) for value in values) + ']'

class LeaseLost(Exception):
    pass

def validate_worker_config():
    if config.RAG_CHUNK_SIZE < 1 or not 0 <= config.RAG_CHUNK_OVERLAP < config.RAG_CHUNK_SIZE:
        raise ValueError('RAG_CHUNK_OVERLAP must be nonnegative and smaller than RAG_CHUNK_SIZE.')
    if config.RAG_MAX_ATTEMPTS < 1 or config.RAG_JOB_LEASE_SECONDS < 30 or config.RAG_RETRY_SECONDS < 1:
        raise ValueError('Invalid RAG attempt, lease, or retry configuration.')
    if config.RAG_POLL_SECONDS < 0.1:
        raise ValueError('RAG_POLL_SECONDS must be at least 0.1.')

def _claim_document(conn, document_id=None):
    with conn.transaction():
        conn.execute(get_query('rag/expire_exhausted.sql'), (config.RAG_MAX_ATTEMPTS,))
        row = conn.execute(get_query('rag/claim_next_document.sql'), (
            config.RAG_MAX_ATTEMPTS, document_id, document_id, uuid4(), config.RAG_JOB_LEASE_SECONDS,
        )).fetchone()
    return row

def _renew_claim(conn, claimed):
    row = conn.execute(get_query('rag/renew_claim.sql'), (
        config.RAG_JOB_LEASE_SECONDS, claimed['document_id'], claimed['lease_token'],
    )).fetchone()
    if row is None:
        raise LeaseLost()

def _mark_failed(conn, claimed, error: Exception):
    message = str(error).replace('\x00', '').strip()[:2000] or type(error).__name__
    delay = min(config.RAG_RETRY_SECONDS * (2 ** min(claimed['attempts'] - 1, 10)), 3600)
    with conn.transaction():
        conn.execute(get_query('rag/fail_document.sql'), (
            message, delay, claimed['document_id'], claimed['lease_token'],
        ))

def process_next_document(conn, document_id=None) -> bool:
    validate_worker_config()
    claimed = _claim_document(conn, document_id)
    if claimed is None:
        return False

    document_id = claimed['document_id']
    try:
        document = conn.execute(
            get_query('rag/get_document_storage.sql'), (document_id,),
        ).fetchone()
        if document is None:
            raise LeaseLost()

        stream = gcs.download(document)
        try:
            document_chunks = build_chunks(stream, document['mime_type'])
        finally:
            stream.close()

        if not document_chunks:
            raise ValueError('Document contains no extractable text. Scanned PDFs require OCR before indexing.')
        _renew_claim(conn, claimed)
        embeddings = embed_chunks([content for content, _ in document_chunks],
                                  heartbeat=lambda: _renew_claim(conn, claimed))
        if len(embeddings) != len(document_chunks):
            raise RuntimeError('Embedding service returned an incomplete result.')

        with conn.transaction():
            # Fencing prevents a delayed/crashed worker from replacing output
            # after another worker has reclaimed the same document.
            if conn.execute(get_query('rag/own_claim.sql'), (document_id, claimed['lease_token'])).fetchone() is None:
                raise LeaseLost()
            conn.execute(get_query('rag/delete_chunks.sql'), (document_id,))
            for index, ((content, page_number), embedding) in enumerate(zip(document_chunks, embeddings)):
                conn.execute(get_query('rag/insert_chunk.sql'), (
                    document_id, index, content, page_number, _vector_literal(embedding),
                ))
            conn.execute(get_query('rag/complete_document.sql'), (document_id, claimed['lease_token']))
        logger.info('Indexed document %s with %d chunks.', document_id, len(document_chunks))
        return True
    except LeaseLost:
        logger.info('Document %s was deleted or claimed by another worker; discarding this attempt.', document_id)
    except Exception as error:
        logger.exception('Failed to process document %s: %s', document_id, error)
        _mark_failed(conn, claimed, error)
        return False
    except Exception as error:
        _mark_failed(conn, claimed, error)
        logger.exception('Failed to index document %s.', document_id)
        raise
