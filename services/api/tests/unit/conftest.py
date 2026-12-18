import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.auth import get_current_user
from app.db import get_session
from app.main import app
from app.models import Base, Defect, Project, ProjectMember, User

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 16
JPG = b"\xff\xd8\xff\xe0" + b"0" * 16
PDF = b"%PDF-1.4\n" + b"0" * 16
EXE = b"MZ\x90\x00" + b"0" * 16


def valid_form(**overrides: str) -> dict[str, str]:
    data = {
        "title": "Checkout button does nothing",
        "description": "Nothing happens after a session timeout.",
        "severity": "High",
    }
    data.update(overrides)
    return data


def count_defects(session: Session) -> int:
    return len(session.scalars(select(Defect)).all())


@pytest.fixture
def session():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with sessionmaker(engine)() as s:
        yield s


@pytest.fixture
def current_user(session):
    user = User(id="u1", email="mk@example.test", display_name="MK")
    session.add(user)
    session.commit()
    return user


@pytest.fixture
def member_project(session, current_user):
    project = Project(id="p1", name="Payments portal")
    session.add_all([project, ProjectMember(project_id="p1", user_id=current_user.id)])
    session.commit()
    return project.id


@pytest.fixture
def other_project(session):
    session.add(Project(id="p2", name="Legacy billing"))
    session.commit()
    return "p2"


@pytest.fixture
def client(session, current_user):
    app.dependency_overrides[get_session] = lambda: session
    app.dependency_overrides[get_current_user] = lambda: current_user
    yield TestClient(app)
    app.dependency_overrides.clear()
