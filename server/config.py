import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name('.env'))

DATABASE_URL = os.getenv('DATABASE_URL', '')
CLERK_ISSUER_URL = os.getenv('CLERK_ISSUER_URL', '').rstrip('/')
GCP_PROJECT_ID = os.getenv('GCP_PROJECT_ID', 'rt-pweb-prod')
GCS_DOCUMENTS_BUCKET = os.getenv('GCS_DOCUMENTS_BUCKET', '')
MAX_DOCUMENT_SIZE = 20 * 1024 * 1024
FRONTEND_ORIGINS = [origin.strip().rstrip('/') for origin in os.getenv(
    'FRONTEND_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173'
).split(',') if origin.strip()]
