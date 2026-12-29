import logging
import re
from functools import lru_cache
from io import BytesIO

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

def embed_chunks(chunks: list[str]) -> list[list[float]]:
    model = embedding_model()
    embeddings = []
    for start in range(0, len(chunks), 20):
        inputs = [
            TextEmbeddingInput(text=text, task_type='RETRIEVAL_DOCUMENT')
            for text in chunks[start:start + 20]
        ]
        embeddings.extend(item.values for item in model.get_embeddings(inputs))
    return embeddings

def _vector_literal(values: list[float]) -> str:
    return '[' + ','.join(str(value) for value in values) + ']'

def _claim_document(conn):
    with conn.transaction():
        row = conn.execute(
            get_query('rag/claim_next_document.sql'), (config.RAG_MAX_ATTEMPTS,),
        ).fetchone()
    return row

def _mark_failed(conn, document_id, error: Exception):
    message = str(error).strip()[:2000] or type(error).__name__
    with conn.transaction():
        conn.execute(get_query('rag/fail_document.sql'), (message, document_id))

def process_next_document(conn) -> bool:
    claimed = _claim_document(conn)
    if claimed is None:
        return False

    document_id = claimed['document_id']
    try:
        document = conn.execute(
            get_query('rag/get_document_storage.sql'), (document_id,),
        ).fetchone()
        if document is None:
            raise ValueError(f'Document {document_id} is missing or not ready.')

        stream = gcs.download(document)
        try:
            document_chunks = build_chunks(stream, document['mime_type'])
        finally:
            stream.close()

        if not document_chunks:
            raise ValueError('Document contains no extractable text.')

        embeddings = embed_chunks([content for content, _ in document_chunks])
        if len(embeddings) != len(document_chunks):
            raise RuntimeError('Embedding service returned an incomplete result.')

        with conn.transaction():
            conn.execute(get_query('rag/delete_chunks.sql'), (document_id,))
            for index, ((content, page_number), embedding) in enumerate(zip(document_chunks, embeddings)):
                conn.execute(get_query('rag/insert_chunk.sql'), (
                    document_id, index, content, page_number, _vector_literal(embedding),
                ))
            conn.execute(get_query('rag/complete_document.sql'), (document_id,))
        logger.info('Indexed document %s with %d chunks.', document_id, len(document_chunks))
        return True
    except Exception as error:
        _mark_failed(conn, document_id, error)
        logger.exception('Failed to index document %s.', document_id)
        raise
