import logging

import psycopg
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import config

def configure_middleware(app: FastAPI):
    app.add_middleware(
        CORSMiddleware, allow_origins=config.FRONTEND_ORIGINS,
        allow_methods=['GET', 'POST', 'PATCH', 'DELETE'],
        allow_headers=['Authorization', 'Content-Type'],
    )

    @app.exception_handler(psycopg.Error)
    def database_error(request, error):
        logging.getLogger(__name__).error('Workspace database error: %s', type(error).__name__)
        return JSONResponse(
            status_code=503,
            content={'detail': 'Workspace storage is temporarily unavailable. Please try again.'},
        )

    @app.middleware('http')
    async def private_api_responses(request, call_next):
        response = await call_next(request)
        if request.url.path.startswith('/api/'):
            response.headers['Cache-Control'] = 'no-store'
        return response
