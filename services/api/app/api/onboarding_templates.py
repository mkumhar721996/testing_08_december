from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_session
from app.models import OnboardingTemplate, OnboardingTemplateTask
from app.schemas import TemplateIn, TemplateOut, TemplateSummary
from app.security import require_hr

router = APIRouter(
    prefix="/onboarding-templates",
    tags=["onboarding-templates"],
    dependencies=[Depends(require_hr)],
)

SessionDep = Annotated[Session, Depends(get_session)]


def _find(session: Session, template_id: int) -> OnboardingTemplate:
    template = session.get(OnboardingTemplate, template_id)
    if template is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Template not found")
    return template


def _tasks(payload: TemplateIn) -> list[OnboardingTemplateTask]:
    return [
        OnboardingTemplateTask(position=i, title=t.title, days_after_start=t.days_after_start)
        for i, t in enumerate(payload.tasks)
    ]


@router.get("", response_model=list[TemplateSummary])
def list_templates(session: SessionDep) -> list[TemplateSummary]:
    templates = session.scalars(
        select(OnboardingTemplate).order_by(OnboardingTemplate.name, OnboardingTemplate.id)
    ).all()
    return [
        TemplateSummary(
            id=t.id,
            name=t.name,
            task_count=len(t.tasks),
            min_days=min((x.days_after_start for x in t.tasks), default=None),
            max_days=max((x.days_after_start for x in t.tasks), default=None),
            updated_at=t.updated_at,
        )
        for t in templates
    ]


@router.post("", response_model=TemplateOut, status_code=status.HTTP_201_CREATED)
def create_template(payload: TemplateIn, session: SessionDep) -> OnboardingTemplate:
    template = OnboardingTemplate(name=payload.name, tasks=_tasks(payload))
    session.add(template)
    session.commit()
    session.refresh(template)
    return template


@router.get("/{template_id}", response_model=TemplateOut)
def get_template(template_id: int, session: SessionDep) -> OnboardingTemplate:
    return _find(session, template_id)


@router.put("/{template_id}", response_model=TemplateOut)
def update_template(
    template_id: int, payload: TemplateIn, session: SessionDep
) -> OnboardingTemplate:
    template = _find(session, template_id)
    template.name = payload.name
    template.tasks = _tasks(payload)
    template.updated_at = datetime.now(UTC)
    session.commit()
    session.refresh(template)
    return template


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_template(template_id: int, session: SessionDep) -> Response:
    session.delete(_find(session, template_id))
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
