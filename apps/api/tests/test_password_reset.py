import re

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.rate_limit import limiter
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.modules.auth.models import (
    AuthSession,
    PasswordResetToken,
    User,
    UserRoleAssignment,
)


def test_forgot_and_reset_password_end_to_end(monkeypatch) -> None:
    sent_emails: list[dict[str, str]] = []

    def fake_send_email(*, to_email: str, subject: str, text_body: str, html_body=None) -> bool:
        sent_emails.append({"to": to_email, "subject": subject, "body": text_body})
        return True

    monkeypatch.setattr("app.modules.auth.service.send_email", fake_send_email)

    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(
        engine,
        tables=[
            User.__table__,
            UserRoleAssignment.__table__,
            AuthSession.__table__,
            PasswordResetToken.__table__,
        ],
    )
    session_local = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    db = session_local()

    limiter._storage.reset()
    app.dependency_overrides[get_db] = lambda: db
    try:
        client = TestClient(app)
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "resetuser@example.com",
                "password": "OldPassword1234!",
                "display_name": "Reset Tester",
            },
        )
        assert reg.status_code == 201

        forgot = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "resetuser@example.com"},
        )
        assert forgot.status_code == 200
        assert len(sent_emails) == 1
        match = re.search(r"token=([A-Za-z0-9_-]+)", sent_emails[0]["body"])
        assert match is not None
        raw_token = match.group(1)

        reset = client.post(
            "/api/v1/auth/reset-password",
            json={"token": raw_token, "new_password": "NewPassword5678!"},
        )
        assert reset.status_code == 200

        # Old password rejected, new password succeeds
        old_login = client.post(
            "/api/v1/auth/login",
            json={"email": "resetuser@example.com", "password": "OldPassword1234!"},
        )
        assert old_login.status_code == 401

        new_login = client.post(
            "/api/v1/auth/login",
            json={"email": "resetuser@example.com", "password": "NewPassword5678!"},
        )
        assert new_login.status_code == 200

        # Token is single-use
        reuse = client.post(
            "/api/v1/auth/reset-password",
            json={"token": raw_token, "new_password": "AnotherPassword9999!"},
        )
        assert reuse.status_code == 400
    finally:
        limiter._storage.reset()
        app.dependency_overrides.clear()
        db.close()
