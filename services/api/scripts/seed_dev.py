"""Insert one HR/manager employee so a fresh database has a first manager. Safe to re-run.

Run from services/api: `uv run python -m scripts.seed_dev`
"""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_engine
from app.models import Employee

MANAGER_EMAIL = "maya.chen@product.example"


def seed(session: Session) -> bool:
    if session.scalar(select(Employee.id).where(Employee.work_email == MANAGER_EMAIL)) is not None:
        return False
    session.add(
        Employee(
            name="Maya Chen",
            work_email=MANAGER_EMAIL,
            job_title="People Operations Manager",
            start_date=date(2020, 1, 1),
        )
    )
    session.commit()
    return True


if __name__ == "__main__":
    with Session(get_engine()) as s:
        print("Seeded manager." if seed(s) else "Manager already exists.")
