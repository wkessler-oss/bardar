"""Run: python3 -m unittest discover tests"""
import http.client
import json
import os
import sys
import threading
import unittest
from http.server import HTTPServer
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "api"))
import signup

ENV = {"TURNSTILE_SITE_KEY": "site", "TURNSTILE_SECRET_KEY": "secret", "RESEND_API_KEY": "key"}
GOOD = {"email": " Sam@Example.com ", "token": "t", "fax": ""}


class SignupTest(unittest.TestCase):
    def attempt(self, data=GOOD, verify=(200, {"success": True}), save=(201, {}), found=404, env=ENV,
                mail=(200, {})):
        self.calls = []
        self.headers = {}

        def fake(url, body=None, headers=None):
            self.calls.append((url, body))
            if url == signup.VERIFY_URL:
                return verify
            if url == signup.EMAILS_URL:
                self.headers = headers
                return mail
            return (found, {}) if body is None else save

        with mock.patch.dict(os.environ, env, clear=True), mock.patch.object(signup, "call_json", fake):
            return signup.signup(data)

    def saved(self):
        return [b["email"] for u, b in self.calls if u == signup.CONTACTS_URL]

    def mailed(self):
        return [b for u, b in self.calls if u == signup.EMAILS_URL]

    def test_saves_normalized_email(self):
        self.assertEqual(self.attempt(), 200)
        self.assertEqual(self.saved(), ["sam@example.com"])

    def test_new_signup_gets_one_confirmation_after_the_save(self):
        self.assertEqual(self.attempt(), 200)
        self.assertEqual(self.calls[-2][0], signup.CONTACTS_URL)
        (mail,) = self.mailed()
        self.assertEqual(mail["to"], ["sam@example.com"])
        self.assertEqual(mail["from"], "bardar <will@bardar.io>")
        self.assertIn("<h1", mail["html"])
        self.assertIn("You're on the list.", mail["text"])
        key = self.headers["Idempotency-Key"]
        self.assertNotIn("sam", key)
        self.attempt()
        self.assertEqual(self.headers["Idempotency-Key"], key)  # a double submit sends once

    def test_repeat_signup_looks_identical_but_gets_no_second_email(self):
        self.assertEqual(self.attempt(found=200), 200)
        self.assertEqual(self.calls[-1][0], signup.CONTACTS_URL + "/sam%40example.com")
        self.assertEqual((self.saved(), self.mailed()), ([], []))

    def test_unclear_lookup_still_saves_but_sends_nothing(self):
        for code in (0, 429, 500):
            self.assertEqual(self.attempt(found=code), 200)
            self.assertEqual((self.saved(), self.mailed()), (["sam@example.com"], []))

    def test_failed_confirmation_does_not_fail_a_saved_signup(self):
        for code in (0, 403, 429, 500):
            self.assertEqual(self.attempt(mail=(code, {})), 200)

    def test_failed_save_is_never_reported_as_success(self):
        for code in (0, 401, 409, 422, 429, 500):
            self.assertEqual(self.attempt(save=(code, {})), 502)
            self.assertEqual(self.mailed(), [])

    def test_bot_check_failure_or_outage_saves_nothing(self):
        for verify, want in (((200, {"success": False}), 403), ((200, {}), 403), ((0, {}), 502)):
            self.assertEqual(self.attempt(verify=verify), want)
            self.assertEqual(self.saved(), [])

    def test_hidden_field_saves_nothing(self):
        self.assertEqual(self.attempt({**GOOD, "fax": "1"}), 200)
        self.assertEqual(self.calls, [])

    def test_bad_input(self):
        bad = ["", "a", "a@b", "a@b.c\nx@y.z", "a b@c.de", "a@b.co,c@d.ef", "a" * 250 + "@b.co", None, ["a@b.co"], {}]
        for email in bad:
            self.assertEqual(self.attempt({**GOOD, "email": email}), 400, email)
        for data in ([], None, "x", {}, {"email": "a@b.co"}, {**GOOD, "token": 1}):
            self.assertEqual(self.attempt(data), 400, data)

    def test_missing_keys(self):
        for name in ("TURNSTILE_SECRET_KEY", "RESEND_API_KEY"):
            self.assertEqual(self.attempt(env={k: v for k, v in ENV.items() if k != name}), 503)

    def test_logs_name_the_cause_but_never_the_address(self):
        for kw, want in (
            ({"verify": (200, {"success": False, "error-codes": ["invalid-input-response"]})}, "invalid-input-response"),
            ({"save": (403, {"name": "restricted_api_key", "message": "sam@example.com"})}, "403 restricted_api_key"),
            ({"mail": (429, {"name": "daily_quota_exceeded", "message": "sam@example.com"})}, "429 daily_quota_exceeded"),
        ):
            with mock.patch("builtins.print") as out:
                self.attempt(**kw)
            line = " ".join(map(str, out.call_args.args))
            self.assertIn(want, line)
            self.assertNotIn("sam@", line)

    def test_http_layer(self):
        with mock.patch.dict(os.environ, ENV), mock.patch.object(signup.handler, "log_message"), \
                mock.patch.object(signup, "call_json", lambda *a: (200, {"success": True})):
            srv = HTTPServer(("127.0.0.1", 0), signup.handler)
            threading.Thread(target=srv.serve_forever, daemon=True).start()
            try:
                def req(method, body=None, headers={}):
                    c = http.client.HTTPConnection(*srv.server_address, timeout=5)
                    c.request(method, "/api/signup", body, headers)
                    r = c.getresponse()
                    return r.status, json.loads(r.read())

                self.assertEqual(req("GET"), (200, {"sitekey": "site"}))
                self.assertEqual(req("POST", json.dumps(GOOD)), (200, {"ok": True}))
                for body in ("", "{", b"\xff"):
                    self.assertEqual(req("POST", body)[0], 400)
                # Only claim the size: the server refuses unread, and a real body would race the reset.
                self.assertEqual(req("POST", headers={"Content-Length": "5000"})[0], 400)
            finally:
                srv.shutdown()
                srv.server_close()


if __name__ == "__main__":
    unittest.main()
