from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.core.security import hash_password
from app.database.session import SessionLocal
from app.main import app
from app.models import (
    Department,
    Event,
    Faculty,
    Role,
    Skill,
    Student,
    StudentActivity,
    StudentSkill,
    User,
    UserRole,
)


def _ensure_test_fixtures():
    """Isolated test-only fixtures (production seed.py contains ZERO demo data)."""
    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == "admin@sti.edu").first():
            return
        pw = hash_password("Password123!")
        it_dept = db.query(Department).filter(Department.code == "IT").first()
        r_admin = db.query(Role).filter(Role.name == "ADMIN").first()
        r_fac = db.query(Role).filter(Role.name == "FACULTY").first()
        r_stu = db.query(Role).filter(Role.name == "STUDENT").first()

        def mk_user(email, name, role_obj, role_name):
            u = User(email=email, full_name=name, password_hash=pw, primary_role=role_name, is_active=True)
            db.add(u)
            db.flush()
            db.add(UserRole(user_id=u.id, role_id=role_obj.id))
            return u

        mk_user("admin@sti.edu", "Test Admin", r_admin, "ADMIN")
        fu = mk_user("faculty@sti.edu", "Test Faculty", r_fac, "FACULTY")
        db.add(Faculty(user_id=fu.id, employee_id="FAC-TEST-1", department_id=it_dept.id, is_approved=True))

        su1 = mk_user("student@sti.edu", "Aarav Nair", r_stu, "STUDENT")
        st1 = Student(user_id=su1.id, register_number="SEC25IT001", department_id=it_dept.id, academic_year=3, section="A")
        db.add(st1)
        su2 = mk_user("diya.menon@sti.edu", "Diya Menon", r_stu, "STUDENT")
        st2 = Student(user_id=su2.id, register_number="SEC25IT014", department_id=it_dept.id, academic_year=3, section="A")
        db.add(st2)
        db.flush()

        cyb = db.query(Skill).filter(Skill.name == "Cybersecurity").first()
        react = db.query(Skill).filter(Skill.name == "React").first()
        if cyb:
            db.add(StudentSkill(student_id=st1.id, skill_id=cyb.id, proficiency="Expert", verification_status="Verified"))
        if react:
            db.add(StudentSkill(student_id=st2.id, skill_id=react.id, proficiency="Expert", verification_status="Verified"))

        today = date.today()
        db.add(StudentActivity(student_id=st1.id, title="CTF Win", category_type="TECHNICAL", subcategory="CTF", organizer="Test", event_date=today - timedelta(days=10), description="d", achievement="1st Place Winner", official_status="Faculty Verified", skills_demonstrated=["Cybersecurity"]))
        db.add(StudentActivity(student_id=st2.id, title="Hack Win", category_type="TECHNICAL", subcategory="Hackathons", organizer="Test", event_date=today - timedelta(days=10), description="d", achievement="1st Place Winner", official_status="Faculty Verified", skills_demonstrated=["React"]))

        db.add(Event(title="Test CTF", description="Test CTF desc", category_type="TECHNICAL", subcategory="CTF", organizer="IT", event_date=today + timedelta(days=10), application_deadline=today + timedelta(days=5), location="Lab", required_skills=["Cybersecurity"], department_restrictions=["IT"], status="Published"))
        db.add(Event(title="Test Hackathon", description="Test Hack desc", category_type="TECHNICAL", subcategory="Hackathons", organizer="IT", event_date=today + timedelta(days=15), application_deadline=today + timedelta(days=7), location="Hall", required_skills=["React"], department_restrictions=["IT"], status="Published"))
        db.commit()
    finally:
        db.close()


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        _ensure_test_fixtures()
        yield c


def _login(client: TestClient, email: str, password: str = "Password123!"):
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    data = res.json()
    return data["access_token"], data["user"]


def test_root_declares_strictly_three_roles(client):
    res = client.get("/")
    assert res.status_code == 200
    body = res.json()
    assert set(body["roles"]) == {"STUDENT", "FACULTY", "ADMIN"}
    assert "HOD" not in body["roles"]


def test_auth_and_rbac_enforcement(client):
    stu_token, stu_user = _login(client, "student@sti.edu")
    assert stu_user["role"] == "STUDENT"

    # Student MUST be blocked from Admin & Faculty verification endpoints
    res = client.get("/api/v1/admin/users", headers={"Authorization": f"Bearer {stu_token}"})
    assert res.status_code == 403

    res = client.get("/api/v1/verification/queue", headers={"Authorization": f"Bearer {stu_token}"})
    assert res.status_code == 403

    # Unauthenticated request MUST return 401
    assert client.get("/api/v1/students").status_code == 401

    # Unknown user MUST return 403 Unauthorized account
    unk = client.post("/api/v1/auth/login", json={"email": "unknown@sti.edu", "password": "Password123!"})
    assert unk.status_code == 403
    assert "unauthorized account" in unk.json()["detail"].lower()


def test_ctf_vs_hackathon_explainable_ai_matching(client):
    fac_token, fac_user = _login(client, "faculty@sti.edu")
    assert fac_user["role"] == "FACULTY"
    headers = {"Authorization": f"Bearer {fac_token}"}

    events = client.get("/api/v1/events", headers=headers).json()["items"]
    ctf_event = next(e for e in events if e["subcategory"] == "CTF")
    hack_event = next(e for e in events if e["subcategory"] == "Hackathons")

    # For CTF, Aarav Nair (verified CTF/Cybersecurity experience) should rank #1
    ctf_res = client.post(f"/api/v1/matching/run/{ctf_event['id']}", headers=headers)
    assert ctf_res.status_code == 200
    ctf_ranked = ctf_res.json()["results"]
    assert ctf_ranked[0]["full_name"] == "Aarav Nair"
    assert "verified" in ctf_ranked[0]["explanation"].lower()

    # For Hackathon, Diya Menon (verified Hackathon/Full-Stack experience) should rank #1
    hack_res = client.post(f"/api/v1/matching/run/{hack_event['id']}", headers=headers)
    assert hack_res.status_code == 200
    hack_ranked = hack_res.json()["results"]
    assert hack_ranked[0]["full_name"] == "Diya Menon"


def test_student_activity_never_auto_approved(client):
    stu_token, _ = _login(client, "student@sti.edu")
    res = client.post(
        "/api/v1/activities",
        headers={"Authorization": f"Bearer {stu_token}"},
        json={
            "title": "Pytest Security Workshop",
            "category_type": "TECHNICAL",
            "subcategory": "Cybersecurity",
            "organizer": "STI Test Org",
            "event_date": "2026-12-01",
            "description": "Hands-on security workshop submission test.",
            "participation_type": "Individual",
            "achievement": "Participant",
            "skills_demonstrated": ["Cybersecurity"],
        },
    )
    assert res.status_code == 201
    act = res.json()
    assert act["official_status"] == "Submitted"  # AI never auto-approves

    # Clean up test activity
    del_res = client.delete(f"/api/v1/activities/{act['id']}", headers={"Authorization": f"Bearer {stu_token}"})
    assert del_res.status_code == 200


def test_admin_config_and_audit_logs(client):
    adm_token, adm_user = _login(client, "admin@sti.edu")
    assert adm_user["role"] == "ADMIN"
    headers = {"Authorization": f"Bearer {adm_token}"}

    cfg = client.get("/api/v1/admin/ai-config", headers=headers)
    assert cfg.status_code == 200
    assert abs(cfg.json()["weight_experience"] - 0.40) < 0.001

    logs = client.get("/api/v1/admin/audit-logs", headers=headers)
    assert logs.status_code == 200
    assert len(logs.json()["items"]) > 0


def test_faculty_create_event_with_short_description(client):
    fac_token, _ = _login(client, "faculty@sti.edu")
    headers = {"Authorization": f"Bearer {fac_token}"}
    res = client.post(
        "/api/v1/events",
        headers=headers,
        json={
            "title": "Quick Test Event",
            "description": "short",
            "category_type": "TECHNICAL",
            "subcategory": "Hackathons",
            "organizer": "IT Dept",
            "event_date": "2027-01-10",
            "application_deadline": "2027-01-02",
            "location": "Lab 1",
            "required_skills": ["Python", "React"],
            "participation_type": "Team",
            "min_team_size": 2,
            "max_team_size": 4,
            "available_positions": 16,
        },
    )
    assert res.status_code == 201, res.text
    ev = res.json()
    assert ev["title"] == "Quick Test Event"
    # Clean up test event so pytest never pollutes the live DB
    client.delete(f"/api/v1/events/{ev['id']}", headers=headers)


def test_student_leaderboard_returns_ranked_items(client):
    stu_token, _ = _login(client, "student@sti.edu")
    res = client.get("/api/v1/students/leaderboard", headers={"Authorization": f"Bearer {stu_token}"})
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) >= 2
    assert items[0]["rank"] == 1
    assert any(it["is_me"] for it in items)
