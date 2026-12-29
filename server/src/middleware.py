import logging
from tempfile import SpooledTemporaryFile

import psycopg
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import config

class DocumentUploadLimitMiddleware:
    """Bound multipart bodies before FastAPI spools uploaded files."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http' or scope['method'] != 'POST' or scope['path'].rstrip('/') != '/api/documents':
            await self.app(scope, receive, send)
            return
        limit = config.MAX_DOCUMENT_SIZE + 1024 * 1024  # Multipart headers/fields.
        rejected = JSONResponse(status_code=413, content={'detail': 'Documents must be 20 MB or smaller.'})
        for name, value in scope.get('headers', []):
            if name.lower() == b'content-length':
                try:
                    if int(value) > limit:
                        await rejected(scope, receive, send)
                        return
                except ValueError:
                    await JSONResponse(status_code=400, content={'detail': 'Invalid request size.'})(scope, receive, send)
                    return
        with SpooledTemporaryFile(max_size=1024 * 1024) as body:
            size = 0
            while True:
                message = await receive()
                if message['type'] == 'http.disconnect':
                    return
                chunk = message.get('body', b'')
                size += len(chunk)
                if size > limit:
                    await rejected(scope, receive, send)
                    return
                body.write(chunk)
                if not message.get('more_body', False):
                    break
            body.seek(0)
            delivered = False

            async def replay():
                nonlocal delivered
                if delivered:
                    return await receive()
                chunk = body.read(64 * 1024)
                more = body.tell() < size
                delivered = not more
                return {'type': 'http.request', 'body': chunk, 'more_body': more}

            await self.app(scope, replay, send)


def configure_middleware(app: FastAPI):
    app.add_middleware(DocumentUploadLimitMiddleware)
    app.add_middleware(
        CORSMiddleware, allow_origins=config.FRONTEND_ORIGINS,
        allow_methods=['GET', 'POST', 'PATCH', 'DELETE'],
        allow_headers=['Authorization', 'Content-Type'],
    )

    @app.exception_handler(psycopg.Error)
    def database_error(request, error):
        logging.getLogger(__name__).error('Database error: %s', type(error).__name__)
        return JSONResponse(
            status_code=503,
            content={'detail': 'Storage is temporarily unavailable. Please try again.'},
        )

    @app.middleware('http')
    async def private_api_responses(request, call_next):
        response = await call_next(request)
        if request.url.path.startswith('/api/'):
            response.headers['Cache-Control'] = 'no-store'
        return response
