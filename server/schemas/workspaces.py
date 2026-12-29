from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

class WorkspaceName(BaseModel):
    model_config = ConfigDict(extra='forbid')
    name: str = Field(min_length=1, max_length=120)

    @field_validator('name', mode='before')
    @classmethod
    def trim_name(cls, value):
        return value.strip() if isinstance(value, str) else value

class Workspace(BaseModel):
    id: UUID
    name: str
