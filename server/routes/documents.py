from uuid import UUID
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile
from fastapi.responses import StreamingResponse
from starlette.background import BackgroundTask

from schemas.documents import AttachDocument, Document, DocumentUploadResult
from services import document_service
from src.dependencies import current_user_id, get_db
from src.utils import gcs

document_router = APIRouter()

@document_router.get('/documents', response_model=list[Document])
def list_documents(user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return document_service.list_documents(conn, user_id)

@document_router.post('/documents', response_model=DocumentUploadResult)
def upload_document(file: UploadFile = File(...), workspace_id: UUID | None = Form(None),
                    user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    try:
        return document_service.upload_document(conn, user_id, file, workspace_id)
    finally:
        file.file.close()

@document_router.get('/documents/{document_id}/download')
def download_document(document_id: UUID, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    document = document_service.get_document(conn, user_id, document_id, ready_only=True)
    stream = gcs.download(document)
    return StreamingResponse(
        iter(lambda: stream.read(64 * 1024), b''), media_type='application/octet-stream',
        headers={
            'Content-Disposition': f"attachment; filename*=UTF-8''{quote(document['name'], safe='')}",
            'Content-Length': str(document['size_bytes']),
            'X-Content-Type-Options': 'nosniff',
        },
        background=BackgroundTask(stream.close),
    )

@document_router.delete('/documents/{document_id}', status_code=204)
def delete_document(document_id: UUID, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    document_service.delete_document(conn, user_id, document_id)
    return Response(status_code=204)

@document_router.post('/documents/{document_id}/processing/retry', response_model=Document)
def retry_processing(document_id: UUID, user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return document_service.retry_processing(conn, user_id, document_id)

@document_router.post('/workspaces/{workspace_id}/documents', response_model=Document)
def attach_document(workspace_id: UUID, body: AttachDocument,
                    user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return document_service.attach_document(conn, user_id, workspace_id, body.document_id)

@document_router.delete('/workspaces/{workspace_id}/documents/{document_id}', response_model=Document)
def detach_document(workspace_id: UUID, document_id: UUID,
                    user_id: UUID = Depends(current_user_id), conn=Depends(get_db)):
    return document_service.detach_document(conn, user_id, workspace_id, document_id)
