from fastapi import FastAPI

from app.api import comments, health

app = FastAPI(title="comp_core_api")
app.include_router(health.router)
app.include_router(comments.router)
