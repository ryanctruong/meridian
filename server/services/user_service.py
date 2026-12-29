from uuid import UUID

from src.utils.db import get_query

def get_or_create_user_id(conn, clerk_user_id: str) -> UUID:
    conn.execute(get_query('users/create.sql'), (clerk_user_id,))
    return conn.execute(get_query('users/get_by_clerk_id.sql'), (clerk_user_id,)).fetchone()['id']
