import json
import logging
import math
from functools import lru_cache
from pathlib import Path

from fastapi import HTTPException
from google import genai
from google.genai import types
from vertexai.language_models import TextEmbeddingInput

import config
from schemas.chat import GroundedAnswer
from services.rag_service import embedding_model

logger = logging.getLogger(__name__)
SYSTEM_PROMPT_PATH = Path(__file__).resolve().parents[2] / 'resources' / 'prompts' / 'document_chat.md'


def load_system_instruction() -> str:
    """Read the server-owned prompt on each answer so edits need no restart."""
    instruction = SYSTEM_PROMPT_PATH.read_text(encoding='utf-8').strip()
    if not instruction:
        raise ValueError('The document chat system prompt is empty.')
    return instruction

@lru_cache
def chat_client():
    if not config.GCP_PROJECT_ID:
        raise HTTPException(503, 'Chat is not configured.')
    return genai.Client(vertexai=True, project=config.GCP_PROJECT_ID, location=config.VERTEX_CHAT_LOCATION,
                        http_options=types.HttpOptions(api_version='v1', timeout=60000))

def embed_question(question: str, previous_questions: list[str]) -> list[float]:
    try:
        text = question
        if previous_questions and len(question) < 120:
            text = f'Previous question: {previous_questions[-1][:800]}\nCurrent question: {question}'
        result = embedding_model().get_embeddings([TextEmbeddingInput(text=text, task_type='RETRIEVAL_QUERY')])
        values = result[0].values
        if len(values) != 768 or not any(values) or not all(math.isfinite(value) for value in values):
            raise ValueError('Query embedding must match the 768-dimensional document index.')
        return values
    except Exception as error:
        logger.error('Question embedding failed: %s', type(error).__name__)
        raise HTTPException(503, 'Unable to search your documents right now. Please try again.') from None

def generate_answer(question: str, previous_questions: list[str], sources: list[dict]) -> GroundedAnswer:
    payload = {
        'question': question,
        'previous_questions': previous_questions,
        'sources': [{'id': index, 'filename': source['document_name'], 'page': source['page_number'],
                     'content': source['content']} for index, source in enumerate(sources, 1)],
    }
    try:
        response = chat_client().models.generate_content(
            model=config.VERTEX_CHAT_MODEL,
            contents=json.dumps(payload, ensure_ascii=False),
            config=types.GenerateContentConfig(
                system_instruction=load_system_instruction(), response_mime_type='application/json',
                response_schema=GroundedAnswer, temperature=0.2, max_output_tokens=4096,
            ),
        )
        if not response.text:
            raise ValueError('No answer returned.')
        return GroundedAnswer.model_validate_json(response.text)
    except HTTPException:
        raise
    except Exception as error:
        logger.error('Answer generation failed: %s', type(error).__name__)
        raise HTTPException(503, 'Unable to generate an answer right now. Please try again.') from None
