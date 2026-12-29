from fastapi import FastAPI

from routes import api_router, health_router
from src.middleware import configure_middleware

app = FastAPI()
configure_middleware(app)
app.include_router(health_router, tags=['health'])
app.include_router(api_router)
