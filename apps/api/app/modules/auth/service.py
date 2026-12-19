import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.email import send_email
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    verify_password,
)
from app.modules.auth.models import (
    AuthSession,
    PasswordResetToken,
    User,
    UserRole,
    UserRoleAssignment,
)
from app.modules.auth.schemas import UserRegister


def get_user_by_email(db: Session, email: str) -> User | None:
    normalized_email = email.strip().casefold()
    return db.scalar(select(User).where(func.lower(User.email) == normalized_email))


def register_user(db: Session, data: UserRegister, make_admin: bool = False) -> User:
    user = User(
        email=data.email.strip().casefold(),
        password_hash=hash_password(data.password),
        display_name=data.display_name,
    )
    role = UserRole.ADMIN if make_admin else UserRole.USER
    user.roles.append(UserRoleAssignment(role=role))

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate(db: Session, email: str, password: str) -> User | None:
    user = get_user_by_email(db, email)
    if not user or not user.is_active or not verify_password(password, user.password_hash):
        return None
    return user


def issue_token_pair(
    db: Session,
    user: User,
    *,
    revoke_session: AuthSession | None = None,
) -> dict[str, str | int]:
    session_id = uuid4()
    refresh_jti = uuid4()
    expires_at = datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days)
    session = AuthSession(
        id=session_id,
        user_id=user.id,
        refresh_jti=str(refresh_jti),
        expires_at=expires_at,
    )
    if revoke_session is not None:
        revoke_session.revoked_at = datetime.now(UTC)
    db.add(session)
    db.commit()
    return {
        "access_token": create_access_token(str(user.id), session_id),
        "refresh_token": create_refresh_token(str(user.id), session_id, refresh_jti),
        "expires_in": settings.access_token_expire_minutes * 60,
    }


def user_to_out_dict(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "display_name": user.display_name,
        "roles": [assignment.role.value for assignment in user.roles],
    }


def _hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def request_password_reset(db: Session, email: str) -> bool:
    user = get_user_by_email(db, email)
    if not user or not user.is_active:
        return False

    raw_token = secrets.token_urlsafe(32)
    expires_at = datetime.now(UTC) + timedelta(minutes=30)
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=_hash_reset_token(raw_token),
            expires_at=expires_at,
        )
    )
    db.commit()

    base = (settings.public_site_url or settings.frontend_url).rstrip("/")
    reset_url = f"{base}/reset-password?token={raw_token}"
    send_email(
        to_email=user.email,
        subject="Reset your FSOCIETY password",
        text_body=(
            f"We received a request to reset your FSOCIETY account password.\n\n"
            f"Reset link (valid for 30 minutes):\n{reset_url}\n\n"
            f"If you did not request this, you can safely ignore this email."
        ),
    )
    return True


def reset_password_with_token(db: Session, raw_token: str, new_password: str) -> bool:
    token_hash = _hash_reset_token(raw_token.strip())
    record = db.scalar(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
    )
    if not record or record.used_at is not None:
        return False

    now = datetime.now(UTC)
    expires_at = record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if expires_at <= now:
        return False

    user = db.get(User, record.user_id)
    if not user or not user.is_active:
        return False

    user.password_hash = hash_password(new_password)
    record.used_at = now
    db.execute(
        update(AuthSession)
        .where(AuthSession.user_id == user.id, AuthSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.commit()
    return True
