from fastapi import APIRouter

from .health import health_router
from .workspaces import workspace_router
from .documents import document_router
from .rag_worker import rag_worker_router
from .chat import chat_router
from .research import research_router

api_router = APIRouter(prefix='/api')
api_router.include_router(health_router, tags=['health'])
api_router.include_router(workspace_router, tags=['workspaces'])
api_router.include_router(document_router, tags=['documents'])
api_router.include_router(rag_worker_router, tags=['rag'])
api_router.include_router(chat_router, tags=['chat'])
api_router.include_router(research_router, tags=['research'])
