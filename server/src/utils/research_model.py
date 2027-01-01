import json
import logging
from pathlib import Path

from fastapi import HTTPException
from google.genai import types

import config
from schemas.research import ResearchPlan
from src.utils.chat_model import chat_client

logger = logging.getLogger(__name__)
PROMPT_PATH = Path(__file__).resolve().parents[2] / 'resources' / 'prompts' / 'research_plan.md'

def generate_plan(question, source_mode, document_count):
    try:
        prompt = PROMPT_PATH.read_text(encoding='utf-8').strip()
        if not prompt:
            raise ValueError('Empty research prompt.')
        response = chat_client().models.generate_content(
            model=config.VERTEX_CHAT_MODEL,
            contents=json.dumps({'question': question, 'source_mode': source_mode,
                                 'workspace_document_count': document_count}, ensure_ascii=False),
            config=types.GenerateContentConfig(system_instruction=prompt,
                response_mime_type='application/json', response_schema=ResearchPlan,
                temperature=0.2, max_output_tokens=6000),
        )
        return ResearchPlan.model_validate_json(response.text or '')
    except Exception as error:
        logger.error('Research planning failed: %s', type(error).__name__)
        raise HTTPException(503, 'Unable to generate a research plan right now. Please try again.') from None
