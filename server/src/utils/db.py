from functools import lru_cache
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

import config

QUERIES_DIR = Path(__file__).resolve().parents[2] / 'queries'

def get_connection():
    return psycopg.connect(
        config.DATABASE_URL, row_factory=dict_row, autocommit=True, connect_timeout=10,
    )

@lru_cache
def get_query(filename: str) -> str:
    """Load a server-owned SQL file, not a path supplied by an API caller."""
    return (QUERIES_DIR / filename).read_text()
