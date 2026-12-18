from fastapi import FastAPI

from app.api import auth, defects, health, projects

app = FastAPI(title="comp_core_api")
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(defects.router)
