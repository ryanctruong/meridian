from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class Document(BaseModel):
    id: UUID
    name: str
    size_bytes: int
    mime_type: str
    status: Literal['ready', 'deleting']
    created_at: datetime
    workspace_ids: list[UUID]
    processing_status: Literal['pending', 'processing', 'ready', 'failed'] = 'pending'


class DocumentUploadResult(BaseModel):
    document: Document
    reused: bool


class AttachDocument(BaseModel):
    model_config = ConfigDict(extra='forbid')
    document_id: UUID
