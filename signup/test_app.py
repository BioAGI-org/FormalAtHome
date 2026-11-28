"""Tests for the early-access service. Run from the repo root:

    python3 -m unittest signup/test_app.py
"""

import http.client
import io
import itertools
import json
import os
import sqlite3
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from urllib.parse import urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent))
import app  # noqa: E402

APP = Path(__file__).resolve().with_name("app.py")
_ips = (f"203.0.113.{n}" for n in itertools.count(1))  # TEST-NET-3: one fake client per call


def good(**over):
    body = {"email": "Ada@Example.ORG", "role": "both", "interest": "Additive combinatorics", "consent": True}
    body.update(over)
    return body


class ServiceTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.db = os.path.join(cls.tmp.name, "signups.db")
        with redirect_stderr(io.StringIO()):
            cls.server = app.make_server("127.0.0.1", 0, cls.db)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.tmp.cleanup()

    def setUp(self):
        with sqlite3.connect(self.db) as conn:
            conn.execute("DELETE FROM signups")
        self.ip = next(_ips)
        self.log = io.StringIO()
        ctx = redirect_stderr(self.log)  # keep the request log out of the test output
        ctx.__enter__()
        self.addCleanup(ctx.__exit__, None, None, None)

    def request(self, method, path, body=None, ctype="application/json", headers=None, ip=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        hdrs = {"X-Forwarded-For": ip or self.ip}
        if body is not None:
            if not isinstance(body, (bytes, str)):
                body = json.dumps(body) if ctype == "application/json" else urlencode(body)
            hdrs["Content-Type"] = ctype
        hdrs.update(headers or {})
        conn.request(method, path, body=body, headers=hdrs)
        res = conn.getresponse()
        raw = res.read()
        conn.close()
        return res.status, json.loads(raw) if raw else None, res

    def post(self, path, body, **kw):
        status, data, _ = self.request("POST", path, body, **kw)
        return status, data

    def rows(self):
        with sqlite3.connect(self.db) as conn:
            conn.row_factory = sqlite3.Row
            return [dict(r) for r in conn.execute("SELECT * FROM signups ORDER BY email")]

    # ------------------------------------------------------------ basics

    def test_health(self):
        status, data, res = self.request("GET", "/api/health")
        self.assertEqual((status, data), (200, {"ok": True}))
        self.assertEqual(res.getheader("Content-Type"), "application/json; charset=utf-8")
        self.assertEqual(res.getheader("Cache-Control"), "no-store")

    def test_unknown_paths_and_methods(self):
        self.assertEqual(self.request("GET", "/")[0], 404)
        self.assertEqual(self.request("GET", "/api/nope")[0], 404)
        self.assertEqual(self.post("/api/nope", good())[0], 404)
        status, _, res = self.request("GET", "/api/signup")
        self.assertEqual((status, res.getheader("Allow")), (405, "POST"))
        self.assertEqual(self.post("/api/health", {})[0], 405)

    def test_wal_mode(self):
        with sqlite3.connect(self.db) as conn:
            self.assertEqual(conn.execute("PRAGMA journal_mode").fetchone()[0], "wal")

    # ------------------------------------------------------------ sign-up

    def test_valid_signup_is_stored(self):
        self.assertEqual(self.post("/api/signup", good()), (200, {"ok": True}))
        [row] = self.rows()
        self.assertEqual(row["email"], "Ada@example.org")  # domain lower-cased, local part kept
        self.assertEqual(row["role"], "both")
        self.assertEqual(row["interest"], "Additive combinatorics")
        self.assertEqual(row["consent_version"], app.CONSENT_VERSION)
        self.assertRegex(row["created_at"], r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$")

    def test_no_ip_or_user_agent_is_stored_or_logged(self):
        self.post("/api/signup", good(), headers={"User-Agent": "TestAgent/9"})
        self.assertEqual(set(self.rows()[0]), set(app.COLUMNS))
        with open(self.db, "rb") as f:
            raw = f.read()
        for wal in (self.db + "-wal",):
            if os.path.exists(wal):
                raw += open(wal, "rb").read()
        self.assertNotIn(self.ip.encode(), raw)
        self.assertNotIn(b"TestAgent", raw)
        log = self.log.getvalue()
        self.assertIn("/api/signup", log)
        self.assertNotIn("127.0.0.1", log)
        self.assertNotIn(self.ip, log)

    def test_form_encoded_signup(self):
        body = {"email": "bob@example.org", "role": "mathematician", "interest": "", "consent": "on", app.HONEYPOT: ""}
        self.assertEqual(self.post("/api/signup", body, ctype="application/x-www-form-urlencoded"), (200, {"ok": True}))
        self.assertEqual(self.rows()[0]["role"], "mathematician")

    def test_bad_emails(self):
        for email in ["", "   ", "ada", "ada@", "@example.org", "ada@example", "ada@@example.org", "ada example@x.org",
                      "ada@exa_mple.org", ".ada@example.org", "ad..a@example.org", "ada@1.2.3.4", "ädä@example.org",
                      "a" * 65 + "@example.org", "a@" + "b" * 250 + ".org", None, 42, ["a@b.org"]]:
            with self.subTest(email=email):
                status, data = self.post("/api/signup", good(email=email), ip=next(_ips))
                self.assertEqual(status, 400)
                self.assertEqual((data["ok"], data["field"]), (False, "email"))
        self.assertEqual(self.rows(), [])

    def test_email_length_limit(self):
        local = "a" * 64
        domain = ".".join(["b" * 61] * 3) + ".org"  # 64 + 1 + 189 = 254 characters
        self.assertEqual(len(local + "@" + domain), 254)
        self.assertEqual(self.post("/api/signup", good(email=local + "@" + domain))[0], 200)
        self.assertEqual(self.post("/api/signup", good(email=local + "@c" + domain))[0], 400)

    def test_role_must_be_allowed(self):
        for role in [None, "", "admin", "Both", 1]:
            with self.subTest(role=role):
                status, data = self.post("/api/signup", good(role=role), ip=next(_ips))
                self.assertEqual((status, data["field"]), (400, "role"))
        for role in app.ROLES:
            self.assertEqual(self.post("/api/signup", good(role=role), ip=next(_ips))[0], 200)

    def test_interest_length(self):
        self.assertEqual(self.post("/api/signup", good(interest="x" * 300))[0], 200)
        status, data = self.post("/api/signup", good(interest="x" * 301))
        self.assertEqual((status, data["field"]), (400, "interest"))
        self.assertEqual(self.post("/api/signup", good(interest=["x"]))[0], 400)

    def test_interest_is_tidied(self):
        self.post("/api/signup", good(interest="  Number\r\ntheory\x00\x07  "))
        self.assertEqual(self.rows()[0]["interest"], "Number\ntheory")

    def test_interest_is_optional(self):
        body = good()
        del body["interest"]
        self.assertEqual(self.post("/api/signup", body)[0], 200)
        self.assertEqual(self.rows()[0]["interest"], "")

    def test_consent_required(self):
        for consent in [None, False, "", "no", "false", 0]:
            with self.subTest(consent=consent):
                status, data = self.post("/api/signup", good(consent=consent), ip=next(_ips))
                self.assertEqual((status, data["field"]), (400, "consent"))
        self.assertEqual(self.rows(), [])

    def test_honeypot_pretends_success(self):
        self.assertEqual(self.post("/api/signup", good(**{app.HONEYPOT: "http://spam.example"})), (200, {"ok": True}))
        self.assertEqual(self.post("/api/signup", good(email="not-an-email", **{app.HONEYPOT: "x"})), (200, {"ok": True}))
        self.assertEqual(self.rows(), [])
        self.assertEqual(self.log.getvalue().count("honeypot filled"), 2)
        self.assertEqual(self.post("/api/signup", good(website="https://ada.example"))[0], 200)  # autofill is harmless
        self.assertEqual(len(self.rows()), 1)

    def test_non_ascii_email_gets_its_own_message(self):
        status, data = self.post("/api/signup", good(email="josé@example.org"))
        self.assertEqual((status, data["field"]), (400, "email"))
        self.assertIn("accented", data["error"])

    def test_lone_surrogate_is_refused_cleanly(self):
        body = '{"email": "ada@example.org", "role": "both", "consent": true, "interest": "\\ud800"}'
        status, data = self.post("/api/signup", body)
        self.assertEqual((status, data["field"]), (400, "interest"))
        self.assertEqual(self.rows(), [])

    def test_cross_site_posts_are_refused(self):
        for hdrs in [{"Sec-Fetch-Site": "cross-site"}, {"Sec-Fetch-Site": "same-site"},
                     {"Origin": "https://evil.example"}]:
            with self.subTest(headers=hdrs):
                self.assertEqual(self.post("/api/signup", good(), headers=hdrs, ip=next(_ips))[0], 403)
        self.assertEqual(self.rows(), [])
        host = f"127.0.0.1:{self.port}"
        self.assertEqual(self.post("/api/signup", good(), headers={"Sec-Fetch-Site": "same-origin"})[0], 200)
        self.assertEqual(self.post("/api/signup", good(), headers={"Origin": f"http://{host}"})[0], 200)

    def test_request_log_has_no_query_or_address(self):
        self.request("GET", "/api/health?email=ada@example.org")
        log = self.log.getvalue()
        self.assertIn("GET /api/health 200", log)
        self.assertNotIn("ada@", log)

    def test_resubmit_updates_and_keeps_created_at(self):
        first = self.request("POST", "/api/signup", good(role="mathematician", interest="Topology"))
        with sqlite3.connect(self.db) as conn:
            conn.execute("UPDATE signups SET created_at = '2020-01-01T00:00:00Z'")
        second = self.request("POST", "/api/signup", good(email="ada@EXAMPLE.org", role="agents", interest="Graphs"))
        [row] = self.rows()
        self.assertEqual((row["role"], row["interest"]), ("agents", "Graphs"))
        self.assertEqual(row["created_at"], "2020-01-01T00:00:00Z")
        self.assertNotEqual(row["updated_at"], row["created_at"])
        # New and existing addresses get exactly the same reply.
        self.assertEqual(first[:2], second[:2])

    # ------------------------------------------------------------ unsubscribe

    def test_unsubscribe(self):
        self.post("/api/signup", good(interest="Zyxwvut marker"))
        self.post("/api/signup", good(email="other@example.org"))
        self.assertEqual(self.post("/api/unsubscribe", {"email": "ADA@example.org"}), (200, {"ok": True}))
        self.assertEqual([r["email"] for r in self.rows()], ["other@example.org"])
        # The deleted row is overwritten in the file and gone from the WAL, not just unlinked.
        raw = b"".join(Path(f).read_bytes() for f in (self.db, self.db + "-wal") if os.path.exists(f))
        self.assertNotIn(b"Zyxwvut", raw)

    def test_unsubscribe_never_reveals_membership(self):
        replies = {json.dumps(self.post("/api/unsubscribe", {"email": e}, ip=next(_ips)))
                   for e in ["nobody@example.org", "not an email", "", None]}
        self.assertEqual(replies, {json.dumps([200, {"ok": True}])})
        body = urlencode({"email": "nobody@example.org"})
        self.assertEqual(self.post("/api/unsubscribe", body, ctype="application/x-www-form-urlencoded"), (200, {"ok": True}))

    # ------------------------------------------------------------ limits

    def test_rate_limit_per_client(self):
        for _ in range(app.RATE_LIMIT):  # failed attempts count too
            self.assertEqual(self.post("/api/signup", good(email="x"))[0], 400)
        status, data, res = self.request("POST", "/api/signup", good())
        self.assertEqual(status, 429)
        self.assertFalse(data["ok"])
        self.assertGreater(int(res.getheader("Retry-After")), 0)
        self.assertEqual(self.post("/api/unsubscribe", {"email": "a@b.org"})[0], 429)  # all POSTs count
        self.assertEqual(self.rows(), [])
        self.assertEqual(self.post("/api/signup", good(), ip=next(_ips))[0], 200)  # other clients unaffected
        self.assertEqual(self.request("GET", "/api/health")[0], 200)  # health is not limited

    def test_rate_limiter_window(self):
        now = [0.0]
        rl = app.RateLimiter(limit=2, window=10, clock=lambda: now[0])
        a, b = "198.51.100.7", "198.51.100.8"
        self.assertEqual([rl.check(a), rl.check(a)], [0, 0])
        self.assertEqual(rl.check(a), 10)
        self.assertEqual(rl.check(b), 0)
        now[0] = 10.0
        self.assertEqual(rl.check(a), 0)
        self.assertNotIn(a.encode(), b"".join(rl._hits))  # keys are salted hashes, not addresses

    def test_rate_limiter_memory_is_bounded(self):
        now = [0.0]
        rl = app.RateLimiter(limit=2, window=10, clock=lambda: now[0], max_keys=3)
        self.assertEqual([rl.check(f"198.51.100.{n}") for n in range(3)], [0, 0, 0])
        self.assertGreater(rl.check("198.51.100.99"), 0)  # full: a new client waits
        self.assertEqual(rl.check("198.51.100.1"), 0)  # known clients carry on
        now[0] = 11.0
        self.assertEqual(rl.check("198.51.100.99"), 0)  # the sweep made room

    def test_ipv6_counted_per_64(self):
        self.assertEqual(app.rate_key("2001:db8:1:2:aaaa::1"), app.rate_key("2001:db8:1:2:bbbb::9"))
        self.assertNotEqual(app.rate_key("2001:db8:1:2::1"), app.rate_key("2001:db8:1:3::1"))
        self.assertEqual(app.rate_key("::ffff:198.51.100.7"), "198.51.100.7")
        rl = app.RateLimiter(limit=1, window=10, clock=lambda: 0.0)
        self.assertEqual(rl.check("2001:db8::1"), 0)
        self.assertGreater(rl.check("2001:db8::2"), 0)

    def test_forwarded_for_trusted_only_from_loopback(self):
        self.assertEqual(app.client_ip("127.0.0.1", "1.1.1.1, 9.9.9.9"), "9.9.9.9")
        self.assertEqual(app.client_ip("127.0.0.1", None), "127.0.0.1")
        self.assertEqual(app.client_ip("198.51.100.7", "9.9.9.9"), "198.51.100.7")

    def test_body_limit(self):
        status, data = self.post("/api/signup", good(interest="x" * 5000))
        self.assertEqual(status, 413)
        self.assertFalse(data["ok"])
        status, _ = self.post("/api/signup", json.dumps(good()) + " " * (app.MAX_BODY - len(json.dumps(good()))))
        self.assertEqual(status, 200)  # exactly at the limit is fine

    def test_slow_body_is_cut_off(self):
        old, app.BODY_DEADLINE = app.BODY_DEADLINE, 1.0
        self.addCleanup(setattr, app, "BODY_DEADLINE", old)
        sock = socket.create_connection(("127.0.0.1", self.port), timeout=5)
        self.addCleanup(sock.close)
        sock.sendall(b"POST /api/signup HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\n"
                     b"Content-Length: 100\r\nX-Forwarded-For: " + next(_ips).encode() + b"\r\n\r\n{")
        start = time.monotonic()
        for _ in range(4):  # one byte every 0.4 s: each read is quick, the whole body is not
            time.sleep(0.4)
            try:
                sock.sendall(b" ")
            except OSError:
                break
        reply = sock.recv(4096)
        self.assertIn(b" 408 ", reply.split(b"\r\n")[0])
        self.assertLess(time.monotonic() - start, 3)

    def test_bad_bodies(self):
        self.assertEqual(self.post("/api/signup", "{not json")[0], 400)
        self.assertEqual(self.post("/api/signup", "[1, 2]")[0], 400)
        self.assertEqual(self.post("/api/signup", b"\xff\xfe", ctype="application/json")[0], 400)
        self.assertEqual(self.post("/api/signup", "email=a", ctype="text/plain")[0], 415)
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.putrequest("POST", "/api/signup")
        conn.putheader("Content-Type", "application/json")
        conn.putheader("X-Forwarded-For", next(_ips))
        conn.endheaders()
        res = conn.getresponse()
        self.assertEqual(res.status, 411)
        conn.close()


class BusyTest(unittest.TestCase):
    def test_extra_connections_get_503(self):
        with tempfile.TemporaryDirectory() as tmp, redirect_stderr(io.StringIO()):
            server = app.make_server("127.0.0.1", 0, os.path.join(tmp, "s.db"), workers=1)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                port = server.server_address[1]
                hold = socket.create_connection(("127.0.0.1", port), timeout=5)  # takes the only slot
                time.sleep(0.2)
                conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
                conn.request("GET", "/api/health")
                res = conn.getresponse()
                self.assertEqual(res.status, 503)
                self.assertFalse(json.loads(res.read())["ok"])
                hold.close()
                time.sleep(0.2)
                conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
                conn.request("GET", "/api/health")
                self.assertEqual(conn.getresponse().status, 200)  # the slot came back
            finally:
                server.shutdown()
                server.server_close()


class CliTest(unittest.TestCase):
    def test_export_and_count(self):
        with tempfile.TemporaryDirectory() as tmp:
            db = os.path.join(tmp, "signups.db")
            app.init_db(db)
            app.save_signup(db, "ada@example.org", "both", "Groups, rings\nand fields")
            app.save_signup(db, "eve@example.org", "agents", "=HYPERLINK(\"x\")")
            env = dict(os.environ, FAH_SIGNUP_DB=db)
            run = lambda *a: subprocess.run([sys.executable, str(APP), *a], env=env, capture_output=True, text=True, check=True)
            self.assertEqual(run("count").stdout.strip(), "2")
            out = run("export").stdout
            self.assertTrue(out.startswith("email,role,interest,consent_version,created_at,updated_at"))
            self.assertIn('"Groups, rings\nand fields"', out)
            self.assertIn("'=HYPERLINK", out)  # formula defused for spreadsheets
            self.assertIn(',"=HYPERLINK', run("export", "--raw").stdout)  # left as is for a mail tool
            self.assertEqual(subprocess.run([sys.executable, str(APP), "nonsense"], env=env, capture_output=True).returncode, 2)


if __name__ == "__main__":
    unittest.main()
