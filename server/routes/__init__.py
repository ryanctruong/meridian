from fastapi import APIRouter

from .health import health_router
from .workspaces import workspace_router
from .documents import document_router

api_router = APIRouter(prefix='/api')
api_router.include_router(health_router, tags=['health'])
api_router.include_router(workspace_router, tags=['workspaces'])
api_router.include_router(document_router, tags=['documents'])
