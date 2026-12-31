from uuid import UUID

from fastapi import APIRouter, Depends, Response

from schemas.chat import ChatQuestion, Conversation, ConversationSummary, WorkspaceReadiness
from services import chat_service
from src.dependencies import current_user_id, get_db

chat_router = APIRouter(prefix='/workspaces/{workspace_id}')

@chat_router.get('/chat/status', response_model=WorkspaceReadiness)
def chat_status(workspace_id: UUID, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return chat_service.readiness(conn, user_id, workspace_id)

@chat_router.get('/conversations', response_model=list[ConversationSummary])
def list_conversations(workspace_id: UUID, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return chat_service.list_conversations(conn, user_id, workspace_id)

@chat_router.get('/conversations/{conversation_id}', response_model=Conversation)
def get_conversation(workspace_id: UUID, conversation_id: UUID,
                     user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return chat_service.get_conversation(conn, user_id, workspace_id, conversation_id)

@chat_router.post('/chat', response_model=Conversation)
def ask_question(workspace_id: UUID, body: ChatQuestion,
                 user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return chat_service.answer_question(conn, user_id, workspace_id, body)

@chat_router.delete('/conversations/{conversation_id}', status_code=204)
def delete_conversation(workspace_id: UUID, conversation_id: UUID,
                        user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    chat_service.delete_conversation(conn, user_id, workspace_id, conversation_id)
    return Response(status_code=204)
