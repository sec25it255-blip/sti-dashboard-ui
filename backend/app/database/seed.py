from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import (
    AIConfiguration,
    AcademicBatch,
    Achievement,
    ActivityCategory,
    AuditLog,
    Department,
    Evaluation,
    Event,
    EventAllocation,
    EventApplication,
    EventCategory,
    EventInvitation,
    Faculty,
    Notification,
    Permission,
    Role,
    Semester,
    Skill,
    SkillCategory,
    Student,
    StudentActivity,
    StudentSkill,
    Team,
    TeamMember,
    User,
    UserRole,
    VerificationHistory,
)

TECH_EVENT_CATEGORIES = [
    "Hackathons", "CTF", "Cybersecurity", "Ethical Hacking", "Coding", "Programming",
    "Paper Presentation", "Project Expo", "AI/ML", "Data Science", "Robotics", "IoT",
    "Web Development", "App Development", "UI/UX", "Cloud Computing", "DevOps", "Database",
    "Networking", "Technical Quiz", "Research", "Innovation Challenges", "Open Source",
    "Hardware Design", "Technical Workshops",
]

NON_TECH_EVENT_CATEGORIES = [
    "Cricket", "Football", "Volleyball", "Basketball", "Badminton", "Chess", "Athletics",
    "Dance", "Singing", "Music", "Drama", "Theatre", "Photography", "Drawing", "Painting",
    "Debate", "Public Speaking", "Essay Writing", "Creative Writing", "Leadership",
    "Event Management", "Entrepreneurship", "Volunteering", "NSS", "NCC", "Social Service",
    "Cultural Events", "Environmental Activities",
]

TECH_SKILLS = [
    ("Python", "Programming & CS"),
    ("Java", "Programming & CS"),
    ("C++", "Programming & CS"),
    ("TypeScript", "Programming & CS"),
    ("Web Development", "Software Engineering"),
    ("React", "Software Engineering"),
    ("FastAPI", "Software Engineering"),
    ("App Development", "Software Engineering"),
    ("UI/UX", "Design & Product"),
    ("Artificial Intelligence", "AI & Data"),
    ("Machine Learning", "AI & Data"),
    ("Data Science", "AI & Data"),
    ("Database Management", "AI & Data"),
    ("Cybersecurity", "Security & Infra"),
    ("Ethical Hacking", "Security & Infra"),
    ("Web Exploitation", "Security & Infra"),
    ("Cryptography", "Security & Infra"),
    ("Reverse Engineering", "Security & Infra"),
    ("Digital Forensics", "Security & Infra"),
    ("Cloud Computing", "Security & Infra"),
    ("DevOps", "Security & Infra"),
    ("Networking", "Security & Infra"),
    ("Robotics", "Hardware & IoT"),
    ("IoT", "Hardware & IoT"),
]

NON_TECH_SKILLS = [
    ("Leadership", "Leadership & Soft Skills"),
    ("Communication", "Leadership & Soft Skills"),
    ("Public Speaking", "Leadership & Soft Skills"),
    ("Teamwork", "Leadership & Soft Skills"),
    ("Event Management", "Leadership & Soft Skills"),
    ("Entrepreneurship", "Leadership & Soft Skills"),
    ("Debate", "Arts & Expression"),
    ("Writing", "Arts & Expression"),
    ("Photography", "Arts & Expression"),
    ("Music", "Arts & Expression"),
    ("Dance", "Arts & Expression"),
    ("Sports", "Sports & Athletics"),
    ("Chess", "Sports & Athletics"),
    ("Volunteering", "Community"),
]


def seed_database(db: Session) -> None:
    """Idempotent seed for roles, categories, skills, departments, AI config, and clearly labeled DEMO users/data."""
    # Roles: strictly THREE primary roles (STUDENT, FACULTY, ADMIN). NO HOD role.
    role_map = {}
    for rname, desc in [
        ("STUDENT", "Student portal user"),
        ("FACULTY", "Faculty verifier, event organizer, and allocator"),
        ("ADMIN", "Platform administrator"),
    ]:
        role = db.query(Role).filter(Role.name == rname).first()
        if not role:
            role = Role(name=rname, description=desc)
            db.add(role)
            db.flush()
        role_map[rname] = role

    # Permissions
    for code, desc in [
        ("activities:verify", "Verify student activities"),
        ("skills:verify", "Verify student skills"),
        ("events:manage", "Create and manage events"),
        ("matching:run", "Run AI candidate matching"),
        ("allocations:manage", "Manage teams and event allocations"),
        ("admin:configure", "Manage platform configuration and users"),
    ]:
        if not db.query(Permission).filter(Permission.code == code).first():
            db.add(Permission(code=code, description=desc))

    # AI Configuration default weights
    if not db.query(AIConfiguration).filter(AIConfiguration.key == "default").first():
        db.add(
            AIConfiguration(
                key="default",
                weight_experience=0.40,
                weight_skills=0.25,
                weight_achievements=0.20,
                weight_recency=0.10,
                weight_reliability=0.05,
                min_match_threshold=0.20,
                enable_dean_verified_status=True,
                model_name="sti-hybrid-semantic-v1",
                change_history=[
                    {
                        "timestamp": date.today().isoformat(),
                        "actor": "system",
                        "summary": "Initialized default STI matching weights (40/25/20/10/5).",
                    }
                ],
            )
        )

    # Departments
    dept_map = {}
    for code, name, desc in [
        ("CSE", "Computer Science & Engineering", "Computing, AI, Systems, and Software"),
        ("IT", "Information Technology", "Web, Cloud, Data, and Enterprise Systems"),
        ("CYB", "Cybersecurity", "Network Defense, Cryptography, and Ethical Hacking"),
        ("ECE", "Electronics & Communication", "Embedded Systems, IoT, and Robotics"),
        ("AIDS", "AI & Data Science", "Machine Learning, Analytics, and Applied AI"),
    ]:
        d = db.query(Department).filter(Department.code == code).first()
        if not d:
            d = Department(code=code, name=name, description=desc)
            db.add(d)
            db.flush()
        dept_map[code] = d

    # Batches & Semesters
    for bname, s, e in [("2023-2027", 2023, 2027), ("2024-2028", 2024, 2028), ("2025-2029", 2025, 2029)]:
        if not db.query(AcademicBatch).filter(AcademicBatch.name == bname).first():
            db.add(AcademicBatch(name=bname, start_year=s, end_year=e))

    for num in range(1, 9):
        if not db.query(Semester).filter(Semester.number == num).first():
            db.add(Semester(number=num, name=f"Semester {num}"))

    # Event & Activity Categories
    for cname in TECH_EVENT_CATEGORIES:
        if not db.query(EventCategory).filter(EventCategory.name == cname).first():
            db.add(EventCategory(name=cname, category_type="TECHNICAL"))
        if not db.query(ActivityCategory).filter(ActivityCategory.name == cname).first():
            db.add(ActivityCategory(name=cname, category_type="TECHNICAL"))

    for cname in NON_TECH_EVENT_CATEGORIES:
        if not db.query(EventCategory).filter(EventCategory.name == cname).first():
            db.add(EventCategory(name=cname, category_type="NON_TECHNICAL"))
        if not db.query(ActivityCategory).filter(ActivityCategory.name == cname).first():
            db.add(ActivityCategory(name=cname, category_type="NON_TECHNICAL"))

    # Skill Categories & Skills
    sc_map = {}
    for sname, stype in [
        ("Programming & CS", "TECHNICAL"),
        ("Software Engineering", "TECHNICAL"),
        ("Design & Product", "TECHNICAL"),
        ("AI & Data", "TECHNICAL"),
        ("Security & Infra", "TECHNICAL"),
        ("Hardware & IoT", "TECHNICAL"),
        ("Leadership & Soft Skills", "NON_TECHNICAL"),
        ("Arts & Expression", "NON_TECHNICAL"),
        ("Sports & Athletics", "NON_TECHNICAL"),
        ("Community", "NON_TECHNICAL"),
    ]:
        sc = db.query(SkillCategory).filter(SkillCategory.name == sname).first()
        if not sc:
            sc = SkillCategory(name=sname, category_type=stype)
            db.add(sc)
            db.flush()
        sc_map[sname] = sc

    skill_map = {}
    for sname, cname in TECH_SKILLS:
        sk = db.query(Skill).filter(Skill.name == sname).first()
        if not sk:
            sk = Skill(name=sname, category_id=sc_map[cname].id, category_type="TECHNICAL")
            db.add(sk)
            db.flush()
        skill_map[sname] = sk

    for sname, cname in NON_TECH_SKILLS:
        sk = db.query(Skill).filter(Skill.name == sname).first()
        if not sk:
            sk = Skill(name=sname, category_id=sc_map[cname].id, category_type="NON_TECHNICAL")
            db.add(sk)
            db.flush()
        skill_map[sname] = sk

    db.flush()

    # Production mode: ZERO demo users, students, events, or activities are seeded.
    # Only essential reference metadata (roles, permissions, AI weights, IT dept,
    # academic batches, semesters, categories, and skill catalog) is initialized.
    import os
    admin_email = os.getenv("BOOTSTRAP_ADMIN_EMAIL", "").strip().lower()
    admin_pw = os.getenv("BOOTSTRAP_ADMIN_PASSWORD", "").strip()
    if admin_email and admin_pw and not db.query(User).filter(User.email == admin_email).first():
        u = User(
            email=admin_email,
            full_name="Administrator",
            password_hash=hash_password(admin_pw),
            primary_role="ADMIN",
            is_active=True,
            is_email_verified=True,
            is_demo=False,
        )
        db.add(u)
        db.flush()
        db.add(UserRole(user_id=u.id, role_id=role_map["ADMIN"].id))

    db.commit()
