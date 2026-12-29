from uuid import UUID

from fastapi import Depends, HTTPException

import config
from services import user_service
from src.utils.auth import current_clerk_user
from src.utils import db

def get_db():
    if not config.DATABASE_URL:
        raise HTTPException(503, 'Workspace storage is not configured.')
    with db.get_connection() as conn:
        yield conn

def current_user_id(clerk_user_id: str = Depends(current_clerk_user), conn=Depends(get_db)) -> UUID:
    return user_service.get_or_create_user_id(conn, clerk_user_id)
