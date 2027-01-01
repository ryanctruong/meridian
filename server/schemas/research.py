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


class StartResearch(StrictModel):
    execution_id: UUID
    revision: int = Field(ge=1)
    allow_external_search: bool = False


class ReportParagraph(StrictModel):
    text: str = Field(min_length=1, max_length=4000)
    source_ids: list[int] = Field(min_length=1, max_length=12)


class ReportSection(StrictModel):
    title: str = Field(min_length=1, max_length=160)
    paragraphs: list[ReportParagraph] = Field(min_length=1, max_length=6)


class ResearchReport(StrictModel):
    title: str = Field(min_length=1, max_length=160)
    summary: list[ReportParagraph] = Field(min_length=1, max_length=3)
    sections: list[ReportSection] = Field(min_length=1, max_length=8)
    limitations: list[str] = Field(min_length=1, max_length=8)


class EvidenceSource(BaseModel):
    source_id: int
    kind: Literal['external', 'workspace']
    title: str
    url: str | None = None
    excerpt: str = ''
    evidence_type: Literal['page_text', 'search_excerpt', 'document_chunk']
    accessed_at: str
    document_id: UUID | None = None
    chunk_id: UUID | None = None
    page_number: int | None = None
    chunk_index: int | None = None
    available: bool = True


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
    execution_status: Literal['idle', 'queued', 'running', 'completed', 'failed', 'cancelled'] = 'idle'
    execution_id: UUID | None = None
    progress_step: int = 0
    progress_message: str = ''
    execution_error: str | None = None
    attempts: int = 0
    started_at: datetime | None = None
    finished_at: datetime | None = None
    report: ResearchReport | None = None
    evidence: list[EvidenceSource] = Field(default_factory=list)
