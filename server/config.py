import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name('.env'))

DATABASE_URL = os.getenv('DATABASE_URL', '')
CLERK_ISSUER_URL = os.getenv('CLERK_ISSUER_URL', '').rstrip('/')
GCP_PROJECT_ID = os.getenv('GCP_PROJECT_ID', '')

VERTEX_AI_LOCATION = os.getenv('VERTEX_AI_LOCATION', 'us-central1')
VERTEX_EMBEDDING_MODEL = os.getenv('VERTEX_EMBEDDING_MODEL', 'text-embedding-005')
VERTEX_CHAT_MODEL = os.getenv('VERTEX_CHAT_MODEL', 'gemini-3.8-flash')
VERTEX_CHAT_LOCATION = os.getenv('VERTEX_CHAT_LOCATION', 'global')
CHAT_TOP_K = int(os.getenv('CHAT_TOP_K', '6'))
CHAT_MIN_SIMILARITY = float(os.getenv('CHAT_MIN_SIMILARITY', '0.3'))
CHAT_CONTEXT_CHARS = int(os.getenv('CHAT_CONTEXT_CHARS', '24000'))

TAVILY_API_KEY = os.getenv('TAVILY_API_KEY', '')
RESEARCH_MAX_ATTEMPTS = 3
RESEARCH_MAX_SOURCES = 24
RESEARCH_CONTEXT_CHARS = 48000
RESEARCH_LEASE_SECONDS = 180
RESEARCH_TIMEOUT_SECONDS = 900

RAG_WORKER_TOKEN = os.getenv('RAG_WORKER_TOKEN', '')
RAG_MAX_ATTEMPTS = int(os.getenv('RAG_MAX_ATTEMPTS', '5'))
RAG_CHUNK_SIZE = int(os.getenv('RAG_CHUNK_SIZE', '4000'))
RAG_CHUNK_OVERLAP = int(os.getenv('RAG_CHUNK_OVERLAP', '400'))
RAG_POLL_SECONDS = float(os.getenv('RAG_POLL_SECONDS', '3'))
RAG_JOB_LEASE_SECONDS = int(os.getenv('RAG_JOB_LEASE_SECONDS', '900'))
RAG_RETRY_SECONDS = int(os.getenv('RAG_RETRY_SECONDS', '30'))
RAG_PUSH_AUDIENCE = os.getenv('RAG_PUSH_AUDIENCE', '')
RAG_PUSH_SERVICE_ACCOUNT = os.getenv('RAG_PUSH_SERVICE_ACCOUNT', '')

GCS_DOCUMENTS_BUCKET = os.getenv('GCS_DOCUMENTS_BUCKET', '')
MAX_DOCUMENT_SIZE = 20 * 1024 * 1024

FRONTEND_ORIGINS = [origin.strip().rstrip('/') for origin in os.getenv(
    'FRONTEND_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173'
).split(',') if origin.strip()]
