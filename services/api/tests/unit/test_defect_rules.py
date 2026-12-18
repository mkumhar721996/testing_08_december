import pytest

from app.services.defects import ProjectNotFound, create_defect
from tests.unit.conftest import count_defects, valid_form


class TestDefectRules:
    @pytest.mark.parametrize("field", ["title", "description", "severity"])
    def test_missing_required_field_is_not_logged(self, client, session, member_project, field):
        data = valid_form()
        data.pop(field)
        r = client.post(f"/projects/{member_project}/defects", data=data)
        assert r.status_code == 422
        assert any(e["field"] == field for e in r.json()["errors"])
        assert count_defects(session) == 0

    @pytest.mark.parametrize("field", ["title", "description", "severity"])
    def test_blank_required_field_is_not_logged(self, client, session, member_project, field):
        r = client.post(
            f"/projects/{member_project}/defects", data=valid_form(**{field: "   "})
        )
        assert r.status_code == 422
        assert any(e["field"] == field for e in r.json()["errors"])
        assert count_defects(session) == 0

    def test_missing_project_is_not_logged(self, session, current_user):
        with pytest.raises(ProjectNotFound):
            create_defect(
                session,
                user_id=current_user.id,
                project_id="",
                title="t",
                description="d",
                severity="High",
                steps=None,
                environment=None,
                files=[],
            )
        assert count_defects(session) == 0

    @pytest.mark.parametrize("sev", ["Critical", "High", "Medium", "Low"])
    def test_each_severity_is_stored(self, client, member_project, sev):
        r = client.post(
            f"/projects/{member_project}/defects", data=valid_form(severity=sev)
        )
        assert r.status_code == 201
        assert r.json()["severity"] == sev

    def test_unknown_severity_is_not_logged(self, client, session, member_project):
        r = client.post(
            f"/projects/{member_project}/defects", data=valid_form(severity="Urgent")
        )
        assert r.status_code == 422
        assert count_defects(session) == 0

    @pytest.mark.parametrize("omit", [["steps"], ["environment"], ["steps", "environment"]])
    def test_optional_fields_may_be_omitted(self, client, member_project, omit):
        data = valid_form(steps="1. Sign in", environment="Safari 17")
        for key in omit:
            data.pop(key)
        r = client.post(f"/projects/{member_project}/defects", data=data)
        assert r.status_code == 201
        assert r.json()["attachment_count"] == 0

    def test_only_required_fields_is_logged(self, client, member_project):
        r = client.post(f"/projects/{member_project}/defects", data=valid_form())
        assert r.status_code == 201

    def test_title_of_255_characters_is_logged(self, client, member_project):
        r = client.post(
            f"/projects/{member_project}/defects", data=valid_form(title="t" * 255)
        )
        assert r.status_code == 201

    def test_title_of_256_characters_is_not_logged(self, client, session, member_project):
        r = client.post(
            f"/projects/{member_project}/defects", data=valid_form(title="t" * 256)
        )
        assert r.status_code == 422
        assert any(e["field"] == "title" for e in r.json()["errors"])
        assert count_defects(session) == 0

    def test_description_of_10000_characters_is_logged(self, client, member_project):
        r = client.post(
            f"/projects/{member_project}/defects",
            data=valid_form(description="d" * 10_000),
        )
        assert r.status_code == 201

    def test_description_of_10001_characters_is_not_logged(
        self, client, session, member_project
    ):
        r = client.post(
            f"/projects/{member_project}/defects",
            data=valid_form(description="d" * 10_001),
        )
        assert r.status_code == 422
        assert any(e["field"] == "description" for e in r.json()["errors"])
        assert count_defects(session) == 0
