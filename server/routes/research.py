from uuid import UUID

from fastapi import APIRouter, Depends

from schemas.research import CreateResearch, ResearchRun, ReviewResearch
from services import research_service
from src.dependencies import current_user_id, get_db

research_router = APIRouter(prefix='/workspaces/{workspace_id}/research')

@research_router.get('', response_model=list[ResearchRun])
def list_runs(workspace_id: UUID, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return research_service.list_runs(conn, user_id, workspace_id)

@research_router.post('', response_model=ResearchRun)
def create_run(workspace_id: UUID, body: CreateResearch, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return research_service.create_run(conn, user_id, workspace_id, body)

@research_router.get('/{run_id}', response_model=ResearchRun)
def get_run(workspace_id: UUID, run_id: UUID, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return research_service.get_run(conn, user_id, workspace_id, run_id)

@research_router.patch('/{run_id}', response_model=ResearchRun)
def save_plan(workspace_id: UUID, run_id: UUID, body: ReviewResearch, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return research_service.review_run(conn, user_id, workspace_id, run_id, body)

@research_router.post('/{run_id}/approve', response_model=ResearchRun)
def approve_plan(workspace_id: UUID, run_id: UUID, body: ReviewResearch, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return research_service.review_run(conn, user_id, workspace_id, run_id, body, approve=True)
