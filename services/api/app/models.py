from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class OnboardingTemplate(Base):
    __tablename__ = "onboarding_templates"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now())
    tasks: Mapped[list["OnboardingTemplateTask"]] = relationship(
        back_populates="template",
        cascade="all, delete-orphan",
        order_by="OnboardingTemplateTask.position",
    )


class OnboardingTemplateTask(Base):
    """A template's task. Nothing may reference this table: assignment copies values."""

    __tablename__ = "onboarding_template_tasks"
    __table_args__ = (CheckConstraint("days_after_start >= 0", name="ck_days_after_start"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    template_id: Mapped[int] = mapped_column(
        ForeignKey("onboarding_templates.id", ondelete="CASCADE")
    )
    position: Mapped[int]
    title: Mapped[str]
    days_after_start: Mapped[int]
    template: Mapped[OnboardingTemplate] = relationship(back_populates="tasks")
