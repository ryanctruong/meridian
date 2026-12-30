from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ChatQuestion(BaseModel):
    model_config = ConfigDict(extra='forbid')
    conversation_id: UUID
    request_id: UUID
    question: str = Field(min_length=1, max_length=4000)

    @field_validator('question', mode='before')
    @classmethod
    def clean_question(cls, value):
        if isinstance(value, str):
            if '\x00' in value:
                raise ValueError('Questions cannot contain null characters.')
            return value.strip()
        return value


class Citation(BaseModel):
    source_id: int
    chunk_id: UUID
    document_id: UUID
    document_name: str
    page_number: int | None
    chunk_index: int
    excerpt: str = ''
    available: bool = False


class ChatMessage(BaseModel):
    id: UUID
    role: Literal['user', 'assistant']
    content: str
    citations: list[Citation]
    answer_status: str | None
    created_at: datetime


class ConversationSummary(BaseModel):
    id: UUID
    workspace_id: UUID
    title: str
    updated_at: datetime


class Conversation(ConversationSummary):
    messages: list[ChatMessage]


class WorkspaceReadiness(BaseModel):
    attached: int
    ready: int
    pending: int
    failed: int


class AnswerPart(BaseModel):
    text: str = Field(min_length=1, max_length=6000)
    source_ids: list[int] = Field(max_length=12)


class GroundedAnswer(BaseModel):
    sufficient_evidence: bool
    parts: list[AnswerPart] = Field(max_length=12)
