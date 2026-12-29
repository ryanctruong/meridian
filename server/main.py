from fastapi import Depends, FastAPI, HTTPException
import psycopg
from psycopg.rows import dict_row

import config

app = FastAPI()

def get_db():
    with psycopg.connect(config.DATABASE_URL, row_factory=dict_row) as conn:
        yield conn

@app.get("/")
def health_check():
    return {"status": "ok"}

@app.get("/db-test")
def test_db_connection(conn=Depends(get_db)):
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT version();")
            result = cur.fetchone()
        return {"connected": True, "postgres_version": result["version"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
