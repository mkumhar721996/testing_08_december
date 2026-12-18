from unittest.mock import ANY


def test_member_gets_defect_details(as_user, seed):
    r = as_user(seed.maya).get(f"/defects/{seed.defect_a1}")
    assert r.status_code == 200
    assert r.json()["title"] == "Safari checkout button does nothing after timeout"
    assert r.json()["key"] == f"DEF-{seed.defect_a1}"
    assert r.json()["project"] == {"id": seed.project_a, "name": "Payments portal"}


def test_non_member_cannot_open_defect(as_user, seed):
    r = as_user(seed.outsider).get(f"/defects/{seed.defect_a1}")
    assert r.status_code == 403
    assert r.json() == {"detail": "not_a_member"}
    assert "title" not in r.json()


def test_member_of_other_project_cannot_open_defect(as_user, seed):
    assert as_user(seed.tomas).get(f"/defects/{seed.project_b_defect_ids[0]}").status_code == 403


def test_unknown_defect_is_404(as_user, seed):
    assert as_user(seed.maya).get("/defects/9999").status_code == 404


def test_detail_has_all_fields(as_user, seed):
    d = as_user(seed.maya).get(f"/defects/{seed.defect_with_everything}").json()
    for k in (
        "title", "description", "severity", "priority", "status", "reporter",
        "assignee", "steps_to_reproduce", "environment", "attachments",
    ):
        assert k in d
    assert d["steps_to_reproduce"] == "Create a JPY order\nRefund part of it"
    assert d["environment"] == "Safari 17 on macOS 14, staging build 2.8.1"
    assert d["priority"] == "High"
    assert d["attachments"] == [{"id": ANY, "filename": "checkout-error.png", "size_bytes": 1887436}]


def test_unset_optional_fields_are_null(as_user, seed):
    d = as_user(seed.maya).get(f"/defects/{seed.defect_a1}").json()
    assert d["priority"] is None and d["steps_to_reproduce"] is None
    assert d["environment"] is None and d["attachments"] == []
