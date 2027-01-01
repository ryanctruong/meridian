from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

SourceMode = Literal['external', 'workspace', 'combined']


class StrictModel(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)

    @field_validator('*', mode='before')
    @classmethod
    def reject_nulls(cls, value):
        if isinstance(value, str) and '\x00' in value:
            raise ValueError('Text cannot contain null characters.')
        if isinstance(value, list) and any(isinstance(item, str) and (not item.strip() or '\x00' in item) for item in value):
            raise ValueError('List items must contain valid nonempty text.')
        return value


class ResearchStep(StrictModel):
    title: str = Field(min_length=1, max_length=160)
    question: str = Field(min_length=1, max_length=800)
    approach: str = Field(min_length=1, max_length=1200)


class ResearchPlan(StrictModel):
    title: str = Field(min_length=1, max_length=160)
    overview: str = Field(min_length=1, max_length=1800)
    steps: list[ResearchStep] = Field(min_length=3, max_length=6)
    report_sections: list[str] = Field(min_length=3, max_length=8)

    @field_validator('report_sections')
    @classmethod
    def bounded_sections(cls, value):
        if any(len(item) > 160 for item in value):
            raise ValueError('Report section names must be at most 160 characters.')
        return value


class CreateResearch(StrictModel):
    id: UUID
    question: str = Field(min_length=1, max_length=4000)
    source_mode: SourceMode


class ReviewResearch(StrictModel):
    revision: int = Field(ge=1)
    plan: ResearchPlan


class ResearchSource(BaseModel):
    id: UUID
    name: str


class ResearchRun(BaseModel):
    id: UUID
    workspace_id: UUID
    question: str
    source_mode: SourceMode
    source_documents: list[ResearchSource]
    plan: ResearchPlan
    status: Literal['awaiting_approval', 'approved']
    revision: int
    created_at: datetime
    updated_at: datetime
    approved_at: datetime | None
