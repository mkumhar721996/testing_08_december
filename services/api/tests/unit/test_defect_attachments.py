import pytest

from tests.unit.conftest import EXE, JPG, PDF, PNG, count_defects, valid_form

MB10 = 10 * 1024 * 1024


def post(client, project, files):
    return client.post(
        f"/projects/{project}/defects",
        data=valid_form(),
        files=[("files", f) for f in files],
    )


def log_file(name="server.log", size=10):
    return (name, b"x" * size, "text/plain")


class TestDefectAttachments:
    @pytest.mark.parametrize(
        "name,content",
        [
            ("shot.png", PNG),
            ("shot.jpg", JPG),
            ("shot.JPEG", JPG),
            ("spec.pdf", PDF),
            ("notes.txt", b"plain text"),
            ("server.log", b"log line"),
        ],
    )
    def test_allowed_attachment_types_are_attached(self, client, member_project, name, content):
        r = post(client, member_project, [(name, content, "application/octet-stream")])
        assert r.status_code == 201
        assert r.json()["attachment_count"] == 1

    @pytest.mark.parametrize(
        "name,content",
        [("installer.exe", EXE), ("x.gif", b"GIF89a"), ("fake.png", EXE), ("noext", b"abc")],
    )
    def test_disallowed_attachment_type_is_rejected(
        self, client, session, member_project, name, content
    ):
        r = post(client, member_project, [(name, content, "image/png")])
        assert r.status_code == 422
        assert any(e["field"] == "files" for e in r.json()["errors"])
        assert count_defects(session) == 0

    def test_file_of_exactly_10_mb_is_attached(self, client, member_project):
        r = post(client, member_project, [log_file(size=MB10)])
        assert r.status_code == 201

    def test_file_over_10_mb_is_rejected(self, client, session, member_project):
        r = post(client, member_project, [log_file(size=MB10 + 1)])
        assert r.status_code == 422
        assert any(e["field"] == "files" for e in r.json()["errors"])
        assert count_defects(session) == 0

    def test_fifth_attachment_is_attached(self, client, member_project):
        r = post(client, member_project, [log_file(f"{i}.log") for i in range(5)])
        assert r.status_code == 201
        assert r.json()["attachment_count"] == 5

    def test_sixth_attachment_is_rejected(self, client, session, member_project):
        r = post(client, member_project, [log_file(f"{i}.log") for i in range(6)])
        assert r.status_code == 422
        assert any(e["field"] == "files" for e in r.json()["errors"])
        assert count_defects(session) == 0
