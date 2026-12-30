from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import Request
from google.oauth2 import id_token

import config

bearer = HTTPBearer(auto_error=False)


def require_pubsub_identity(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
    if not config.RAG_PUSH_AUDIENCE or not config.RAG_PUSH_SERVICE_ACCOUNT:
        raise HTTPException(503, 'Pub/Sub ingestion is not configured.')
    if credentials is None:
        raise HTTPException(401, 'Pub/Sub authentication required.')
    try:
        claims = id_token.verify_oauth2_token(
            credentials.credentials, Request(), audience=config.RAG_PUSH_AUDIENCE,
        )
    except ValueError:
        raise HTTPException(401, 'Invalid Pub/Sub identity.') from None
    except GoogleAuthError:
        raise HTTPException(503, 'Pub/Sub identity verification is temporarily unavailable.') from None
    if claims.get('email') != config.RAG_PUSH_SERVICE_ACCOUNT or claims.get('email_verified') is not True:
        raise HTTPException(403, 'Pub/Sub identity is not allowed.')
