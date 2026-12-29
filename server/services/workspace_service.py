from uuid import UUID

from src.utils.db import get_query

def list_workspaces(conn, user_id: UUID):
    return conn.execute(get_query('workspaces/list.sql'), (user_id,)).fetchall()

def create_workspace(conn, user_id: UUID, name: str):
    return conn.execute(get_query('workspaces/create.sql'), (user_id, name)).fetchone()

def rename_workspace(conn, user_id: UUID, workspace_id: UUID, name: str):
    return conn.execute(get_query('workspaces/rename.sql'), (name, workspace_id, user_id)).fetchone()

def delete_workspace(conn, user_id: UUID, workspace_id: UUID):
    return conn.execute(get_query('workspaces/delete.sql'), (workspace_id, user_id)).fetchone()
