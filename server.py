"""SHIVAM VERSE Studio Server.

Serves the static portfolio (with HTTP 206 Range support for MP4 playback)
and provides backend-verified Google OAuth + Gmail SMTP inquiry delivery.
"""

from __future__ import annotations

import html
import json
import mimetypes
import os
import re
import smtplib
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta
from email.message import EmailMessage
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
RECIPIENT_EMAIL = "shivameditor325@gmail.com"
ALLOWED_SCOPES = {"Commercial", "Music Video", "Brand Film", "Color & VFX"}
IST_TZ = timezone(timedelta(hours=5, minutes=30))


def load_dotenv(env_path: Path, *, refresh: bool = False) -> None:
    """Load key=value pairs from .env if present."""
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and val and (refresh or not os.environ.get(key)):
            os.environ[key] = val


def verify_google_id_token(id_token: str, expected_client_id: str) -> dict:
    """Verify a Google ID token via Google's tokeninfo endpoint and enforce claims."""
    if not id_token or len(id_token) > 8192:
        raise ValueError("Missing or malformed Google ID token.")
    if not expected_client_id:
        raise RuntimeError("Server GOOGLE_CLIENT_ID is not configured.")

    query = urllib.parse.urlencode({"id_token": id_token})
    url = f"https://oauth2.googleapis.com/tokeninfo?{query}"
    req = urllib.request.Request(url, headers={"Accept": "application/json"})

    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise ValueError("Invalid or expired Google authentication token.") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError("Unable to reach Google authentication servers.") from exc

    aud = payload.get("aud", "")
    iss = payload.get("iss", "")
    email = (payload.get("email") or "").strip()
    email_verified = str(payload.get("email_verified", "")).lower() == "true"
    exp = int(payload.get("exp", 0) or 0)

    if aud != expected_client_id:
        raise ValueError("Token audience mismatch.")
    if iss not in {"accounts.google.com", "https://accounts.google.com"}:
        raise ValueError("Untrusted token issuer.")
    if exp <= int(time.time()):
        raise ValueError("Google session expired. Please sign in again.")
    if not email or not email_verified:
        raise ValueError("Verified Google email is required.")

    name = (payload.get("name") or email.split("@")[0]).strip()
    picture = (payload.get("picture") or "").strip()

    return {
        "name": name,
        "email": email,
        "picture": picture,
        "sub": payload.get("sub", ""),
    }


def send_via_resend_https(
    visitor_name: str,
    visitor_email: str,
    project_scope: str,
    description: str,
    submitted_at: str,
    api_key: str,
) -> None:
    """Send inquiry notification over HTTPS (port 443) via Resend REST API."""
    from_addr = os.environ.get("RESEND_FROM", "SHIVAM VERSE <onboarding@resend.dev>").strip()
    esc_name = html.escape(visitor_name)
    esc_email = html.escape(visitor_email)
    esc_scope = html.escape(project_scope)
    esc_time = html.escape(submitted_at)
    esc_desc = html.escape(description).replace("\n", "<br>")

    payload = {
        "from": from_addr,
        "to": [RECIPIENT_EMAIL],
        "reply_to": visitor_email,
        "subject": f"[SHIVAM VERSE] New {project_scope} Inquiry from {visitor_name}",
        "text": (
            "New verified project inquiry received on SHIVAM VERSE:\n\n"
            f"Visitor Name     : {visitor_name}\n"
            f"Verified Email   : {visitor_email}\n"
            f"Project Category : {project_scope}\n"
            f"Submitted At     : {submitted_at}\n\n"
            "Project Description:\n"
            "------------------------------------------------------------\n"
            f"{description}\n"
            "------------------------------------------------------------\n"
        ),
        "html": (
            '<div style="background:#080808;color:#f5f5f7;font-family:Arial,sans-serif;padding:24px;border-radius:12px;">'
            '<p style="font-size:12px;letter-spacing:2px;color:#d4af70;margin:0 0 8px;">SHIVAM VERSE // VERIFIED INQUIRY</p>'
            f'<h2 style="margin:0 0 18px;color:#ffffff;">New {esc_scope} Project Brief</h2>'
            '<table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:14px;">'
            f'<tr><td style="padding:6px 0;color:#9a9aa6;width:150px;">Visitor Name</td><td style="padding:6px 0;color:#ffffff;"><strong>{esc_name}</strong></td></tr>'
            f'<tr><td style="padding:6px 0;color:#9a9aa6;">Verified Email</td><td style="padding:6px 0;color:#c084fc;">{esc_email}</td></tr>'
            f'<tr><td style="padding:6px 0;color:#9a9aa6;">Project Type</td><td style="padding:6px 0;color:#ffffff;">{esc_scope}</td></tr>'
            f'<tr><td style="padding:6px 0;color:#9a9aa6;">Submitted At</td><td style="padding:6px 0;color:#ffffff;">{esc_time}</td></tr>'
            "</table>"
            '<div style="padding:14px 16px;background:#121218;border:1px solid rgba(192,132,252,0.3);border-radius:8px;line-height:1.6;">'
            '<div style="font-size:11px;letter-spacing:1.5px;color:#9a9aa6;margin-bottom:6px;">PROJECT DESCRIPTION</div>'
            f'<div style="color:#f5f5f7;">{esc_desc}</div>'
            "</div></div>"
        ),
    }

    req = urllib.request.Request(
        "https://api.resend.com/emails",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "ShivamVerse/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            if resp.status not in (200, 201, 202):
                raise RuntimeError("Resend HTTPS email delivery failed.")
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"Email API error ({exc.code}): {err_body[:180]}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError("Unable to reach Resend HTTPS email service.") from exc


def send_inquiry_email(
    visitor_name: str,
    visitor_email: str,
    project_scope: str,
    description: str,
    submitted_at: str,
) -> None:
    """Send verified project inquiry notification via HTTPS (Resend) or Gmail SMTP."""
    # Re-read .env so newly saved credentials take effect immediately
    load_dotenv(BASE_DIR / ".env", refresh=True)

    resend_key = os.environ.get("RESEND_API_KEY", "").strip()
    if resend_key:
        send_via_resend_https(
            visitor_name=visitor_name,
            visitor_email=visitor_email,
            project_scope=project_scope,
            description=description,
            submitted_at=submitted_at,
            api_key=resend_key,
        )
        return

    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com").strip() or "smtp.gmail.com"
    smtp_port = int((os.environ.get("SMTP_PORT", "465").strip() or "465"))
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    # Google displays 16-char App Passwords with spaces; strip whitespace safely
    smtp_password = re.sub(r"\s+", "", os.environ.get("SMTP_APP_PASSWORD", ""))

    if not smtp_user or not smtp_password:
        raise RuntimeError(
            "Email delivery is not configured on the server (missing SMTP_USER / SMTP_APP_PASSWORD)."
        )

    msg = EmailMessage()
    msg["Subject"] = f"[SHIVAM VERSE] New {project_scope} Inquiry from {visitor_name}"
    msg["From"] = f"SHIVAM VERSE Studio <{smtp_user}>"
    msg["To"] = RECIPIENT_EMAIL
    msg["Reply-To"] = visitor_email

    plain_body = (
        "New verified project inquiry received on SHIVAM VERSE:\n\n"
        f"Visitor Name     : {visitor_name}\n"
        f"Verified Email   : {visitor_email}\n"
        f"Project Category : {project_scope}\n"
        f"Submitted At     : {submitted_at}\n\n"
        "Project Description:\n"
        "------------------------------------------------------------\n"
        f"{description}\n"
        "------------------------------------------------------------\n"
    )
    msg.set_content(plain_body)

    esc_name = html.escape(visitor_name)
    esc_email = html.escape(visitor_email)
    esc_scope = html.escape(project_scope)
    esc_time = html.escape(submitted_at)
    esc_desc = html.escape(description).replace("\n", "<br>")
    html_body = f"""\
    <div style="background:#080808;color:#f5f5f7;font-family:Arial,sans-serif;padding:24px;border-radius:12px;">
      <p style="font-size:12px;letter-spacing:2px;color:#d4af70;margin:0 0 8px;">SHIVAM VERSE // VERIFIED INQUIRY</p>
      <h2 style="margin:0 0 18px;color:#ffffff;">New {esc_scope} Project Brief</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:14px;">
        <tr><td style="padding:6px 0;color:#9a9aa6;width:150px;">Visitor Name</td><td style="padding:6px 0;color:#ffffff;"><strong>{esc_name}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#9a9aa6;">Verified Email</td><td style="padding:6px 0;color:#c084fc;">{esc_email}</td></tr>
        <tr><td style="padding:6px 0;color:#9a9aa6;">Project Type</td><td style="padding:6px 0;color:#ffffff;">{esc_scope}</td></tr>
        <tr><td style="padding:6px 0;color:#9a9aa6;">Submitted At</td><td style="padding:6px 0;color:#ffffff;">{esc_time}</td></tr>
      </table>
      <div style="padding:14px 16px;background:#121218;border:1px solid rgba(192,132,252,0.3);border-radius:8px;line-height:1.6;">
        <div style="font-size:11px;letter-spacing:1.5px;color:#9a9aa6;margin-bottom:6px;">PROJECT DESCRIPTION</div>
        <div style="color:#f5f5f7;">{esc_desc}</div>
      </div>
    </div>
    """
    msg.add_alternative(html_body, subtype="html")

    context = ssl.create_default_context()
    if smtp_port == 465:
        with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15, context=context) as server:
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.ehlo()
            server.starttls(context=context)
            server.ehlo()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)


class ShivamVerseHandler(BaseHTTPRequestHandler):
    """Serves static files with Range support and handles OAuth/contact APIs."""

    server_version = "ShivamVerseHTTP/1.0"

    def send_json(self, status: int, data: dict) -> None:
        raw = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > 65536:
            raise ValueError("Invalid request payload size.")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            self.send_json(HTTPStatus.OK, {"ok": True})
            return

        if parsed.path == "/api/auth-config":
            load_dotenv(BASE_DIR / ".env", refresh=True)
            client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
            resend_ready = bool(os.environ.get("RESEND_API_KEY", "").strip())
            smtp_ready = bool(
                os.environ.get("SMTP_USER", "").strip()
                and re.sub(r"\s+", "", os.environ.get("SMTP_APP_PASSWORD", ""))
            )
            video_overrides = {
                k: os.environ.get(env_k, "").strip()
                for k, env_k in (
                    ("shivan-verse-1", "VIDEO_1_URL"),
                    ("shivam-verse-2", "VIDEO_2_URL"),
                    ("shivam-verse-3", "VIDEO_3_URL"),
                )
                if os.environ.get(env_k, "").strip()
            }
            self.send_json(
                HTTPStatus.OK,
                {
                    "googleClientId": client_id,
                    "oauthConfigured": bool(client_id),
                    "emailConfigured": resend_ready or smtp_ready,
                    "httpsEmailConfigured": resend_ready,
                    "smtpConfigured": smtp_ready,
                    "videoOverrides": video_overrides,
                },
            )
            return

        self.serve_static(parsed.path)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/auth/verify":
            self.handle_auth_verify()
            return
        if parsed.path == "/api/contact":
            self.handle_contact_submit()
            return
        self.send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found."})

    def handle_auth_verify(self) -> None:
        try:
            body = self.read_json_body()
            client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
            user = verify_google_id_token(body.get("idToken", ""), client_id)
            self.send_json(HTTPStatus.OK, {"verified": True, **user})
        except ValueError as exc:
            self.send_json(HTTPStatus.UNAUTHORIZED, {"error": str(exc)})
        except RuntimeError as exc:
            self.send_json(HTTPStatus.SERVICE_UNAVAILABLE, {"error": str(exc)})
        except Exception:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid verification request."})

    def handle_contact_submit(self) -> None:
        try:
            body = self.read_json_body()
            client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
            # Never trust client-supplied email or name; extract solely from verified token
            user = verify_google_id_token(body.get("idToken", ""), client_id)

            scope = str(body.get("scope", "")).strip()
            description = str(body.get("description", "")).strip()

            if scope not in ALLOWED_SCOPES:
                raise ValueError("Please select a valid project scope.")
            if len(description) < 10:
                raise ValueError("Please provide at least 10 characters describing your project.")
            if len(description) > 5000:
                raise ValueError("Project description must be under 5000 characters.")

            now_ist = datetime.now(IST_TZ)
            submitted_at = now_ist.strftime("%d %b %Y, %I:%M %p IST")

            send_inquiry_email(
                visitor_name=user["name"],
                visitor_email=user["email"],
                project_scope=scope,
                description=description,
                submitted_at=submitted_at,
            )

            self.send_json(
                HTTPStatus.OK,
                {
                    "ok": True,
                    "submittedAt": submitted_at,
                    "verifiedEmail": user["email"],
                    "message": (
                        f"Thank you, {user['name']}. Your {scope} inquiry has been verified "
                        f"and delivered to Shivam Verse ({RECIPIENT_EMAIL})."
                    ),
                },
            )
        except ValueError as exc:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
        except RuntimeError as exc:
            self.send_json(HTTPStatus.SERVICE_UNAVAILABLE, {"error": str(exc)})
        except smtplib.SMTPAuthenticationError:
            self.send_json(
                HTTPStatus.SERVICE_UNAVAILABLE,
                {"error": "SMTP authentication failed. Check SMTP_USER and SMTP_APP_PASSWORD in .env."},
            )
        except smtplib.SMTPException:
            self.send_json(
                HTTPStatus.BAD_GATEWAY,
                {"error": "Gmail SMTP server rejected or timed out while sending the notification."},
            )
        except Exception:
            self.send_json(
                HTTPStatus.INTERNAL_SERVER_ERROR,
                {"error": "Failed to deliver email notification. Please try again."},
            )

    def serve_static(self, raw_path: str) -> None:
        rel_path = urllib.parse.unquote(raw_path).lstrip("/") or "index.html"
        target = (BASE_DIR / rel_path).resolve()

        # Prevent directory traversal and never expose hidden dotfiles like .env
        if BASE_DIR not in target.parents and target != BASE_DIR:
            self.send_error(HTTPStatus.FORBIDDEN)
            return
        if any(part.startswith(".") for part in target.relative_to(BASE_DIR).parts):
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        if target.is_dir():
            target = target / "index.html"
        if not target.is_file():
            self.send_error(HTTPStatus.NOT_FOUND)
            return

        file_size = target.stat().st_size
        ctype, _ = mimetypes.guess_type(str(target))
        ctype = ctype or "application/octet-stream"

        range_header = self.headers.get("Range")
        if range_header:
            match = re.match(r"bytes=(\d+)-(\d*)", range_header)
            if match:
                start = int(match.group(1))
                end = int(match.group(2)) if match.group(2) else file_size - 1
                end = min(end, file_size - 1)
                if start >= file_size or start > end:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.end_headers()
                    return

                chunk_len = end - start + 1
                self.send_response(HTTPStatus.PARTIAL_CONTENT)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
                self.send_header("Content-Length", str(chunk_len))
                self.end_headers()
                try:
                    with target.open("rb") as fh:
                        fh.seek(start)
                        remaining = chunk_len
                        while remaining > 0:
                            buf = fh.read(min(65536, remaining))
                            if not buf:
                                break
                            self.wfile.write(buf)
                            remaining -= len(buf)
                except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
                    pass
                return

        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(file_size))
        self.end_headers()
        try:
            with target.open("rb") as fh:
                while True:
                    buf = fh.read(65536)
                    if not buf:
                        break
                    self.wfile.write(buf)
        except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
            pass


def main() -> None:
    load_dotenv(BASE_DIR / ".env")
    host = os.environ.get("HOST", "0.0.0.0").strip() or "0.0.0.0"
    port = int(os.environ.get("PORT", "5500"))
    server = ThreadingHTTPServer((host, port), ShivamVerseHandler)
    print(f"SHIVAM VERSE server listening on http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
