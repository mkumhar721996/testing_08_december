from fastapi import FastAPI

from app.api import employees, health

app = FastAPI(title="comp_core_api")
app.include_router(employees.router)
app.include_router(health.router)
