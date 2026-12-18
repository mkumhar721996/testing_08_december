from sqlalchemy import select

from app.api.auth import get_current_user
from app.config import Settings
from app.main import app
from app.models import Defect, Project, ProjectMember
from tests.unit.conftest import count_defects, valid_form


class TestDefectApi:
    def test_defect_belongs_to_chosen_project(self, client, session, current_user, member_project):
        session.add_all(
            [Project(id="pb", name="Mobile app"), ProjectMember(project_id="pb", user_id="u1")]
        )
        session.commit()
        r = client.post("/projects/pb/defects", data=valid_form())
        assert r.status_code == 201
        assert r.json()["project"] == {"id": "pb", "name": "Mobile app"}
        stored = session.scalars(select(Defect)).one()
        assert stored.project_id == "pb"

    def test_reporter_is_signed_in_user(self, client, session, current_user, member_project):
        r = client.post(
            f"/projects/{member_project}/defects",
            data=valid_form(reporter="someone-else"),
        )
        assert r.status_code == 201
        assert r.json()["reporter"] == {"id": current_user.id, "display_name": "MK"}
        assert session.scalars(select(Defect)).one().reporter_id == current_user.id

    def test_priority_in_form_is_ignored(self, client, session, member_project):
        r = client.post(
            f"/projects/{member_project}/defects", data=valid_form(priority="Critical")
        )
        assert r.status_code == 201
        assert session.scalars(select(Defect)).one().priority is None

    def test_priority_is_null_after_logging(self, client, member_project):
        r = client.post(f"/projects/{member_project}/defects", data=valid_form())
        assert r.json()["priority"] is None

    def test_non_member_cannot_log_a_defect(self, client, session, member_project, other_project):
        r = client.post(f"/projects/{other_project}/defects", data=valid_form())
        assert r.status_code == 403
        assert count_defects(session) == 0

    def test_unknown_project_is_404(self, client, session):
        r = client.post("/projects/nope/defects", data=valid_form())
        assert r.status_code == 404
        assert count_defects(session) == 0

    def test_projects_lists_only_the_callers_projects(
        self, client, member_project, other_project
    ):
        r = client.get("/projects")
        assert r.json() == [{"id": member_project, "name": "Payments portal"}]

    def test_me_returns_the_signed_in_user(self, client, current_user):
        assert client.get("/me").json() == {"id": "u1", "display_name": "MK"}

    def test_header_auth_is_off_by_default(self, client, session, current_user):
        assert Settings().allow_header_auth is False
        app.dependency_overrides.pop(get_current_user)
        r = client.get("/projects", headers={"X-User-Id": current_user.id})
        assert r.status_code == 401
