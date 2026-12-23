"""Signup endpoint. GET returns the public Turnstile key, POST saves an email to Resend and confirms it."""
import hashlib
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler
from pathlib import Path

VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"
CONTACTS_URL = "https://api.resend.com/contacts"
EMAILS_URL = "https://api.resend.com/emails"
EMAIL = re.compile(r"[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+")
MAX_BODY = 4096  # a Turnstile token is at most 2048 characters

TEMPLATE = Path(__file__).resolve().parent.parent / "emails" / "signup-confirmation"
CONFIRMATION = {
    "from": "bardar <will@bardar.io>",
    "subject": "You're on the bardar list",
    "html": TEMPLATE.with_suffix(".html").read_text("utf-8"),
    "text": TEMPLATE.with_suffix(".txt").read_text("utf-8"),
}


def call_json(url, body=None, headers=None):
    """POST body, or GET without one. Return (status, parsed body), status 0 if unreachable."""
    req = urllib.request.Request(
        url,
        None if body is None else json.dumps(body).encode(),
        {"Content-Type": "application/json", "User-Agent": "bardar-signup", **(headers or {})},
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as res:
            return res.status, json.load(res)
    except urllib.error.HTTPError as err:
        try:
            body = json.load(err)
        except (OSError, ValueError):
            body = None
        return err.code, body if isinstance(body, dict) else {}
    except (OSError, ValueError):
        return 0, {}


def signup(data):
    """Return the HTTP status for one signup attempt."""
    secret = os.environ.get("TURNSTILE_SECRET_KEY")
    api_key = os.environ.get("RESEND_API_KEY")
    if not secret or not api_key:
        print("signup: missing environment variables")
        return 503

    if not isinstance(data, dict):
        return 400
    email, token = data.get("email"), data.get("token")
    if not isinstance(email, str) or not isinstance(token, str) or not token:
        return 400
    email = email.strip().lower()
    if len(email) > 254 or not EMAIL.fullmatch(email):
        return 400
    if data.get("fax"):  # hidden field, only bots fill it: look successful, save nothing
        return 200

    status, result = call_json(VERIFY_URL, {"secret": secret, "response": token})
    if status != 200:
        print("signup: turnstile status", status, result.get("error-codes"))
        return 502
    if result.get("success") is not True:
        print("signup: turnstile rejected", result.get("error-codes"))
        return 403

    auth = {"Authorization": f"Bearer {api_key}"}
    # Look them up first: a repeat signup is already done and must not get a second email.
    found, _ = call_json(f"{CONTACTS_URL}/{urllib.parse.quote(email, safe='')}", None, auth)
    if found == 200:
        return 200
    status, error = call_json(CONTACTS_URL, {"email": email}, auth)
    if status not in (200, 201):
        # Log the error name only: the message could contain the address.
        print("signup: resend status", status, error.get("name"))
        return 502
    if found != 404:  # can't tell if they are new, so save without emailing
        print("signup: no confirmation, lookup status", found)
        return 200

    # They are saved, so a failed confirmation is logged but never shown as a failed signup.
    key = "signup-confirmation/" + hashlib.sha256(email.encode()).hexdigest()
    status, error = call_json(EMAILS_URL, {**CONFIRMATION, "to": [email]}, {**auth, "Idempotency-Key": key})
    if status not in (200, 201):
        print("signup: confirmation status", status, error.get("name"))
    return 200


class handler(BaseHTTPRequestHandler):
    def reply(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_GET(self):
        key = os.environ.get("TURNSTILE_SITE_KEY")
        self.reply(200 if key else 503, {"sitekey": key})

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", ""))
            if not 0 < length <= MAX_BODY:
                raise ValueError
            data = json.loads(self.rfile.read(length))
        except ValueError:
            return self.reply(400, {"ok": False})
        status = signup(data)
        self.reply(status, {"ok": status == 200})
