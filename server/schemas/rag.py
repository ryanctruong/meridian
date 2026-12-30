from pydantic import BaseModel, Field


class PubSubMessage(BaseModel):
    attributes: dict[str, str] = Field(default_factory=dict)


class PubSubPush(BaseModel):
    message: PubSubMessage
