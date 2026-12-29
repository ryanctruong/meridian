from fastapi import APIRouter, Depends

from src.dependencies import get_db
from src.utils.auth import current_clerk_user

health_router = APIRouter()

@health_router.get('/')
def health_check():
    return {'status': 'ok'}

@health_router.get('/db-test', dependencies=[Depends(current_clerk_user)])
def test_db_connection(conn=Depends(get_db)):
    conn.execute('SELECT 1')
    return {'connected': True}
