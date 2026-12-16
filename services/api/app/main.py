from fastapi import FastAPI

from app.api import health, menu

app = FastAPI(title="comp_core_api")
app.include_router(health.router)
app.include_router(menu.router)
