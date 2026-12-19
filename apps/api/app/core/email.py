import logging
import smtplib
from email.message import EmailMessage

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


def is_email_configured() -> bool:
    has_resend = bool(settings.resend_api_key and settings.email_from)
    has_smtp = bool(settings.smtp_host and settings.email_from)
    return has_resend or has_smtp


def send_email(
    *,
    to_email: str,
    subject: str,
    text_body: str,
    html_body: str | None = None,
) -> bool:
    """Send a transactional email via Resend or SMTP.

    Never raises or blocks checkout/reset flows when email is unconfigured or fails;
    returns True when accepted by the provider, False otherwise.
    """
    sender = (settings.email_from or "").strip()
    recipient = to_email.strip()
    if not sender or not recipient:
        return False

    if settings.resend_api_key:
        try:
            payload: dict[str, object] = {
                "from": sender,
                "to": [recipient],
                "subject": subject,
                "text": text_body,
            }
            if html_body:
                payload["html"] = html_body
            resp = httpx.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
                timeout=8.0,
            )
            if resp.is_success:
                return True
            logger.warning("Resend rejected email status=%s body=%s", resp.status_code, resp.text[:200])
            return False
        except httpx.HTTPError as exc:
            logger.warning("Resend email delivery failed: %s", exc)
            return False

    if settings.smtp_host:
        try:
            msg = EmailMessage()
            msg["From"] = sender
            msg["To"] = recipient
            msg["Subject"] = subject
            msg.set_content(text_body)
            if html_body:
                msg.add_alternative(html_body, subtype="html")
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=8.0) as server:
                server.starttls()
                if settings.smtp_user and settings.smtp_password:
                    server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
            return True
        except (OSError, smtplib.SMTPException) as exc:
            logger.warning("SMTP email delivery failed: %s", exc)
            return False

    logger.info("Email not configured; skipped sending subject=%r to=%s", subject, recipient)
    return False
