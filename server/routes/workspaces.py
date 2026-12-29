from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from schemas.workspaces import Workspace, WorkspaceName
from services import workspace_service
from src.dependencies import current_user_id, get_db

workspace_router = APIRouter(prefix='/workspaces')

@workspace_router.get('', response_model=list[Workspace])
def list_workspaces(user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return workspace_service.list_workspaces(conn, user_id)

@workspace_router.post('', response_model=Workspace, status_code=201)
def create_workspace(body: WorkspaceName, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return workspace_service.create_workspace(conn, user_id, body.name)

@workspace_router.patch('/{workspace_id}', response_model=Workspace)
def rename_workspace(workspace_id: UUID, body: WorkspaceName, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    workspace = workspace_service.rename_workspace(conn, user_id, workspace_id, body.name)
    if workspace is None:
        raise HTTPException(404, 'Workspace not found.')
    return workspace

@workspace_router.delete('/{workspace_id}', status_code=204)
def delete_workspace(workspace_id: UUID, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    workspace = workspace_service.delete_workspace(conn, user_id, workspace_id)
    if workspace is None:
        raise HTTPException(404, 'Workspace not found.')
    return Response(status_code=204)
