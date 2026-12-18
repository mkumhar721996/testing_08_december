from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import require_hr_admin
from app.db import get_session
from app.models import Employee, OnboardingTask
from app.schemas import EmployeeCreate, EmployeeOut, EmployeeSummary, TaskCreate, TaskOut
from app.services import employees as service

router = APIRouter(prefix="/employees", dependencies=[Depends(require_hr_admin)])


def _field_error(field: str, msg: str, type_: str) -> JSONResponse:
    # Same shape as FastAPI's own validation errors, so the form maps it to the field.
    detail = [{"loc": ["body", field], "msg": msg, "type": type_}]
    return JSONResponse({"detail": detail}, status_code=status.HTTP_422_UNPROCESSABLE_CONTENT)


def _found(session: Session, employee_id: int) -> Employee:
    employee = session.get(Employee, employee_id)
    if employee is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Employee not found.")
    return employee


@router.get("", response_model=list[EmployeeSummary])
def list_employees(session: Session = Depends(get_session)):
    return session.scalars(select(Employee).order_by(Employee.name)).all()


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED)
def create_employee(data: EmployeeCreate, session: Session = Depends(get_session)):
    if session.get(Employee, data.manager_id) is None:
        return _field_error("manager_id", "Choose a manager from the list.", "unknown_manager")
    try:
        return service.create_employee(session, data)
    except service.DuplicateWorkEmail:
        return _field_error(
            "work_email",
            "This work email already belongs to another employee.",
            "duplicate_work_email",
        )


@router.get("/{employee_id}", response_model=EmployeeOut)
def get_employee(employee_id: int, session: Session = Depends(get_session)):
    return _found(session, employee_id)


@router.post("/{employee_id}/onboarding/start", response_model=EmployeeOut)
def start_onboarding(employee_id: int, session: Session = Depends(get_session)):
    _found(session, employee_id)
    return service.start_onboarding(session, employee_id)


@router.get("/{employee_id}/tasks", response_model=list[TaskOut])
def list_tasks(employee_id: int, session: Session = Depends(get_session)):
    _found(session, employee_id)
    return session.scalars(
        select(OnboardingTask).where(OnboardingTask.employee_id == employee_id).order_by(OnboardingTask.id)
    ).all()


@router.post("/{employee_id}/tasks", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def assign_task(employee_id: int, data: TaskCreate, session: Session = Depends(get_session)):
    _found(session, employee_id)
    try:
        return service.assign_task(session, employee_id, data.title)
    except service.OnboardingNotStarted:
        raise HTTPException(status.HTTP_409_CONFLICT, "Onboarding has not started for this employee.")
