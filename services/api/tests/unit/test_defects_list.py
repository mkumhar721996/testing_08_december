def list_url(project_id, page=None):
    suffix = f"?page={page}" if page is not None else ""
    return f"/projects/{project_id}/defects{suffix}"


def test_requires_sign_in(engine, seed):
    from fastapi.testclient import TestClient

    from app.deps import get_conn
    from app.main import app

    def conn_override():
        with engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_conn] = conn_override
    try:
        assert TestClient(app).get(list_url(seed.project_a)).status_code == 401
    finally:
        app.dependency_overrides.clear()


def test_non_member_list_shows_nothing(as_user, seed):
    r = as_user(seed.outsider).get(list_url(seed.project_a))
    assert r.status_code == 403
    assert r.json() == {"detail": "not_a_member"}
    assert "items" not in r.json()


def test_unknown_project_is_404(as_user, seed):
    assert as_user(seed.maya).get(list_url(9999)).status_code == 404


def test_list_only_contains_requested_project(as_user, seed):
    r = as_user(seed.maya).get(list_url(seed.project_a))
    ids = {i["id"] for i in r.json()["items"]}
    assert ids == set(seed.project_a_defect_ids)
    assert ids.isdisjoint(seed.project_b_defect_ids)


def test_defect_reported_by_someone_else_is_listed(as_user, seed):
    r = as_user(seed.maya).get(list_url(seed.project_a))
    reporters = {i["reporter"]["id"] for i in r.json()["items"]}
    assert seed.tomas in reporters and seed.tomas != seed.maya


def test_list_is_newest_first(as_user, seed):
    items = as_user(seed.maya).get(list_url(seed.project_a)).json()["items"]
    stamps = [i["created_at"] for i in items]
    assert stamps == sorted(stamps, reverse=True)
    assert items[0]["id"] == seed.defect_a1  # newest although it has the lowest id


def test_list_item_shape(as_user, seed):
    items = as_user(seed.maya).get(list_url(seed.project_a)).json()["items"]
    first = items[0]
    assert first["key"] == f"DEF-{seed.defect_a1}"
    assert first["assignee"] == {"id": seed.maya, "name": "Maya Kowalski"}
    assert first["reporter"]["id"] == seed.tomas
    assert items[-1]["assignee"] is None


def test_first_page_has_20_of_21(as_user, seed):
    body = as_user(seed.maya).get(list_url(seed.project_21)).json()
    assert len(body["items"]) == 20
    assert (body["total"], body["total_pages"], body["page"], body["page_size"]) == (21, 2, 1, 20)


def test_second_page_has_the_21st_defect(as_user, seed):
    body = as_user(seed.maya).get(list_url(seed.project_21, 2)).json()
    assert [i["title"] for i in body["items"]] == ["Defect 1"]


def test_page_one_after_page_two_returns_first_20(as_user, seed):
    client = as_user(seed.maya)
    first = [i["id"] for i in client.get(list_url(seed.project_21)).json()["items"]]
    client.get(list_url(seed.project_21, 2))
    again = [i["id"] for i in client.get(list_url(seed.project_21, 1)).json()["items"]]
    assert first == again and len(first) == 20


def test_page_zero_is_rejected(as_user, seed):
    assert as_user(seed.maya).get(list_url(seed.project_21, 0)).status_code == 422


def test_empty_project(as_user, seed):
    body = as_user(seed.maya).get(list_url(seed.project_empty)).json()
    assert body["items"] == [] and body["total"] == 0


def test_projects_lists_only_callers_projects(as_user, seed):
    names = {p["name"] for p in as_user(seed.tomas).get("/projects").json()}
    assert names == {"Payments portal"}
    assert as_user(seed.outsider).get("/projects").json() == []
