from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import health, onboarding_templates
from app.db import get_engine
from app.models import Base


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    Base.metadata.create_all(get_engine())
    yield


app = FastAPI(title="comp_core_api", lifespan=lifespan)
app.include_router(health.router)
app.include_router(onboarding_templates.router)
