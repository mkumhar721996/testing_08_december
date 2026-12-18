from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import health, history
from app.db import get_engine, init_schema


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_schema(get_engine())
    yield


app = FastAPI(title="comp_core_api", lifespan=lifespan)
app.include_router(health.router)
app.include_router(history.router)
