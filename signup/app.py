#!/usr/bin/env python3
"""Formal@Home early-access list: a tiny JSON service beside the static site.

Standard library only, so the server needs no install step.

    python3 app.py [serve]   run the HTTP service
    python3 app.py export    print every sign-up as CSV, with formula-like cells defused
    python3 app.py export --raw   the same without defusing, for a mail tool
    python3 app.py count     print the number of sign-ups

Settings come from the environment:
    FAH_SIGNUP_HOST   address to listen on (default 127.0.0.1)
    FAH_SIGNUP_PORT   port to listen on (default 8090)
    FAH_SIGNUP_DB     SQLite file (default signups.db next to this file)

The service stores no IP addresses or user agents and does not log them. The rate
limit keeps a keyed hash of each client address in memory for ten minutes only.
IPv6 clients are counted by their /64 network, since one host can hold many addresses.
"""

import csv
import hashlib
import ipaddress
import json
import math
import os
import re
import secrets
import signal
import sqlite3
import sys
import threading
import time
import traceback
from collections import deque
from contextlib import contextmanager
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROLES = ("mathematician", "agents", "both")
CONSENT_VERSION = "2026-11-28"  # date of the privacy note the person agreed to
MAX_BODY = 4096
MAX_EMAIL = 254
MAX_INTEREST = 300
RATE_LIMIT = 40  # POST requests per client address; campus networks share one address
RATE_WINDOW = 600.0  # seconds
RATE_MAX_KEYS = 20_000  # bound on the limiter's memory; new clients wait when it is full
BODY_DEADLINE = 10.0  # seconds to receive the whole body, however it trickles in
MAX_WORKERS = 32  # requests handled at once; more get a 503 straight away
HONEYPOT = "fah_hp_note"  # a name that browser autofill does not recognise

SCHEMA = """
CREATE TABLE IF NOT EXISTS signups (
    email           TEXT PRIMARY KEY COLLATE NOCASE,
    role            TEXT NOT NULL CHECK (role IN ('mathematician', 'agents', 'both')),
    interest        TEXT NOT NULL DEFAULT '',
    consent_version TEXT NOT NULL,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);
"""
COLUMNS = ("email", "role", "interest", "consent_version", "created_at", "updated_at")

_LABEL = r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
EMAIL_RE = re.compile(r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:" + _LABEL + r"\.)+" + _LABEL, re.ASCII)
CONTROL_RE = re.compile(r"[\x00-\x09\x0b-\x1f\x7f]")  # control characters except newline


# ---------------------------------------------------------------- validation

def normalise_email(raw):
    """Return the address with its domain lower-cased, or None if it is not sane."""
    if not isinstance(raw, str):
        return None
    email = raw.strip()
    if len(email) > MAX_EMAIL or not EMAIL_RE.fullmatch(email):
        return None
    local, domain = email.rsplit("@", 1)
    if local.startswith(".") or local.endswith(".") or ".." in local:
        return None
    if domain.rsplit(".", 1)[1].isdigit():  # 1.2.3.4 is not a domain
        return None
    return local + "@" + domain.lower()


def clean_interest(raw):
    """Return the free-text answer tidied up, or None if it is not text."""
    if raw is None:
        return ""
    if not isinstance(raw, str):
        return None
    try:
        raw.encode("utf-8")  # JSON can carry lone surrogates, which SQLite cannot store
    except UnicodeEncodeError:
        return None
    return CONTROL_RE.sub("", raw.replace("\r\n", "\n").replace("\r", "\n")).strip()


def is_true(value):
    return value is True or (isinstance(value, str) and value.strip().lower() in {"on", "true", "yes", "1"})


def client_ip(peer, forwarded):
    """Trust X-Forwarded-For only from the local proxy, and then only its last entry,
    which is the address Caddy itself saw."""
    if peer in ("127.0.0.1", "::1", "::ffff:127.0.0.1") and forwarded:
        last = forwarded.split(",")[-1].strip()
        if last:
            return last
    return peer


def rate_key(ip):
    """The unit the rate limit counts: one IPv4 address, or one IPv6 /64 network."""
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return ip
    if addr.version == 6:
        if addr.ipv4_mapped:
            return str(addr.ipv4_mapped)
        return str(ipaddress.ip_network(f"{addr}/64", strict=False))
    return str(addr)


# ---------------------------------------------------------------- storage

def utc_now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


@contextmanager
def connect(path):
    conn = sqlite3.connect(path, timeout=5)
    conn.execute("PRAGMA secure_delete=ON")  # overwrite deleted rows instead of leaving them in free pages
    try:
        with conn:  # commit on success, roll back on error
            yield conn
    finally:
        conn.close()


def init_db(path):
    with connect(path) as conn:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.executescript(SCHEMA)


def save_signup(path, email, role, interest):
    now = utc_now()
    with connect(path) as conn:
        conn.execute(
            "INSERT INTO signups (email, role, interest, consent_version, created_at, updated_at)"
            " VALUES (?, ?, ?, ?, ?, ?)"
            " ON CONFLICT (email) DO UPDATE SET role = excluded.role, interest = excluded.interest,"
            " consent_version = excluded.consent_version, updated_at = excluded.updated_at",
            (email, role, interest, CONSENT_VERSION, now, now),
        )


def delete_signup(path, email):
    with connect(path) as conn:
        conn.execute("DELETE FROM signups WHERE email = ?", (email,))
    with connect(path) as conn:
        # Copy the change into the main file and empty the WAL, so the old row is gone from both.
        conn.execute("PRAGMA wal_checkpoint(TRUNCATE)")


def count_signups(path):
    with connect(path) as conn:
        return conn.execute("SELECT COUNT(*) FROM signups").fetchone()[0]


def csv_safe(value):
    """Stop a spreadsheet from running a cell that starts like a formula."""
    return "'" + value if isinstance(value, str) and value[:1] in ("=", "+", "-", "@", "\t", "\r") else value


def export_csv(path, out, raw=False):
    writer = csv.writer(out)
    writer.writerow(COLUMNS)
    with connect(path) as conn:
        for row in conn.execute("SELECT " + ", ".join(COLUMNS) + " FROM signups ORDER BY created_at, email"):
            writer.writerow(row if raw else [csv_safe(v) for v in row])


# ---------------------------------------------------------------- rate limit

class RateLimiter:
    """Sliding window per client. Keys are keyed hashes with a salt that lives only
    in this process, so raw addresses are never kept and nothing reaches disk."""

    def __init__(self, limit=RATE_LIMIT, window=RATE_WINDOW, clock=time.monotonic, max_keys=RATE_MAX_KEYS):
        self.limit, self.window, self.clock, self.max_keys = limit, window, clock, max_keys
        self._salt = secrets.token_bytes(16)
        self._hits = {}
        self._lock = threading.Lock()
        self._pruned = clock()

    def _key(self, ip):
        return hashlib.blake2b(rate_key(ip).encode(), key=self._salt, digest_size=16).digest()

    def check(self, ip):
        """Record one request. Return 0 if it is allowed, else seconds until it would be."""
        now, key = self.clock(), self._key(ip)
        with self._lock:
            if now - self._pruned >= self.window:  # at most one sweep per window
                self._hits = {k: q for k, q in self._hits.items() if q and q[-1] > now - self.window}
                self._pruned = now
            hits = self._hits.get(key)
            if hits is None:
                if len(self._hits) >= self.max_keys:  # full: new clients wait for the next sweep
                    return max(1.0, self._pruned + self.window - now)
                hits = self._hits[key] = deque()
            while hits and hits[0] <= now - self.window:
                hits.popleft()
            if len(hits) >= self.limit:
                return hits[0] + self.window - now
            hits.append(now)
            return 0


# ---------------------------------------------------------------- HTTP

class Handler(BaseHTTPRequestHandler):
    server_version = "fah-signup"
    sys_version = ""
    timeout = 10  # seconds per socket read, so slow clients cannot hold a thread

    def log_message(self, format, *args):  # noqa: A002 (stdlib signature)
        # The stdlib prefixes the client address; this does not.
        sys.stderr.write((format % args) + "\n")

    def log_request(self, code="-", size="-"):
        # Method, path and status only: no query string, which could carry an address.
        code = getattr(code, "value", code)
        path = urlsplit(self.path).path if hasattr(self, "path") else "-"
        self.log_message("%s %s %s", getattr(self, "command", "-"), path, code)

    def send_json(self, status, payload, headers=None):
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def fail(self, status, error, field=None, headers=None):
        payload = {"ok": False, "error": error}
        if field:
            payload["field"] = field
        self.send_json(status, payload, headers)

    def route(self, method):
        path = urlsplit(self.path).path
        routes = {"/api/health": ("GET", self.health), "/api/signup": ("POST", self.signup),
                  "/api/unsubscribe": ("POST", self.unsubscribe)}
        if path not in routes:
            return self.fail(404, "Not found.")
        allowed, action = routes[path]
        if method != allowed:
            return self.fail(405, "Method not allowed.", headers={"Allow": allowed})
        try:
            if method == "POST":
                if not self.same_site():
                    return self.fail(403, "Sign up on the Formal@Home site itself.")
                wait = self.server.limiter.check(client_ip(self.client_address[0], self.headers.get("X-Forwarded-For")))
                if wait:
                    return self.fail(429, "Many people on your network have tried in the last few minutes."
                                     " Please try again in ten minutes.", headers={"Retry-After": str(math.ceil(wait))})
                data = self.read_form()
                if data is None:
                    return
                return action(data)
            return action()
        except (TimeoutError, ConnectionError):
            self.close_connection = True
        except Exception:  # any bug still gets a JSON reply and a log line
            traceback.print_exc()
            self.close_connection = True
            try:
                self.fail(500, "Something went wrong on our side. Please try again later.")
            except OSError:
                pass

    def same_site(self):
        """Refuse posts that a browser made for another site's page. Tools that send
        neither header, such as curl, are allowed."""
        fetch_site = self.headers.get("Sec-Fetch-Site")
        if fetch_site:
            return fetch_site in ("same-origin", "none")
        origin = self.headers.get("Origin")
        if origin:
            return urlsplit(origin).netloc.lower() == (self.headers.get("Host") or "").lower()
        return True

    def do_GET(self):
        self.route("GET")

    def do_POST(self):
        self.route("POST")

    def read_form(self):
        """Parse a JSON or form-encoded body into a dict. On error, reply and return None."""
        if self.headers.get("Transfer-Encoding"):
            self.fail(411, "Send the request with a Content-Length.")
            return None
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            self.fail(411, "Send the request with a Content-Length.")
            return None
        if length < 0:
            self.fail(400, "Bad Content-Length.")
            return None
        if length > MAX_BODY:
            self.close_connection = True
            self.fail(413, "The request is too large.")
            return None
        raw = self.read_body(length)
        if raw is None:
            return None
        ctype = self.headers.get_content_type()
        try:
            text = raw.decode("utf-8")
            if ctype == "application/json":
                data = json.loads(text)
            elif ctype == "application/x-www-form-urlencoded":
                data = {k: v[0] for k, v in parse_qs(text, keep_blank_values=True, max_num_fields=20).items()}
            else:
                self.fail(415, "Send JSON or a form.")
                return None
        except ValueError:  # includes UnicodeDecodeError and json.JSONDecodeError
            self.fail(400, "The request could not be read.")
            return None
        if not isinstance(data, dict):
            self.fail(400, "The request could not be read.")
            return None
        return data

    def read_body(self, length):
        """Read exactly length bytes within BODY_DEADLINE in total. The socket timeout
        alone limits each read, so a client sending a byte every few seconds would
        otherwise hold this thread for as long as it liked."""
        deadline = time.monotonic() + BODY_DEADLINE
        chunks, got = [], 0
        try:
            while got < length:
                left = deadline - time.monotonic()
                if left <= 0:
                    raise TimeoutError
                self.connection.settimeout(left)
                chunk = self.rfile.read1(length - got)
                if not chunk:
                    self.close_connection = True
                    return None  # the client went away
                chunks.append(chunk)
                got += len(chunk)
        except TimeoutError:
            self.close_connection = True
            self.fail(408, "The request took too long to arrive.")
            return None
        finally:
            self.connection.settimeout(self.timeout)
        return b"".join(chunks)

    def health(self):
        self.send_json(200, {"ok": True})

    def signup(self, data):
        # A filled honeypot means a bot: report success and store nothing. Log the hit,
        # without any detail about the client, so autofill trouble would show up.
        if str(data.get(HONEYPOT) or "").strip():
            sys.stderr.write("honeypot filled: reported success, stored nothing\n")
            return self.send_json(200, {"ok": True})
        raw_email = data.get("email")
        if isinstance(raw_email, str) and not raw_email.isascii():
            return self.fail(400, "This list cannot take addresses with accented or non-Latin letters yet."
                             " Please use another address.", "email")
        email = normalise_email(raw_email)
        if email is None:
            return self.fail(400, "Please enter a full email address, such as name@example.org.", "email")
        role = data.get("role")
        if role not in ROLES:
            return self.fail(400, "Please choose the option that describes you.", "role")
        interest = clean_interest(data.get("interest"))
        if interest is None or len(interest) > MAX_INTEREST:
            return self.fail(400, f"Please keep this to {MAX_INTEREST} characters or fewer.", "interest")
        if not is_true(data.get("consent")):
            return self.fail(400, "Please tick the box to agree. We cannot keep your email without it.", "consent")
        try:
            save_signup(self.server.db_path, email, role, interest)
        except sqlite3.Error:
            traceback.print_exc()
            return self.fail(500, "Something went wrong on our side. Please try again later.")
        # The same reply whether the address is new or already listed.
        self.send_json(200, {"ok": True})

    def unsubscribe(self, data):
        email = normalise_email(data.get("email"))
        if email is not None:
            try:
                delete_signup(self.server.db_path, email)
            except sqlite3.Error:
                traceback.print_exc()
                return self.fail(500, "Something went wrong on our side. Please try again later.")
        # Always the same reply, so nobody can test whether an address is listed.
        self.send_json(200, {"ok": True})


_BUSY = json.dumps({"ok": False, "error": "The service is busy. Please try again in a minute."}).encode()
BUSY_REPLY = (b"HTTP/1.1 503 Service Unavailable\r\nContent-Type: application/json; charset=utf-8\r\n"
              b"Retry-After: 30\r\nContent-Length: %d\r\nConnection: close\r\n\r\n" % len(_BUSY)) + _BUSY


class SignupServer(ThreadingHTTPServer):
    """One thread per request, but never more than MAX_WORKERS at once."""

    def __init__(self, *args, workers=MAX_WORKERS, **kw):
        self.slots = threading.BoundedSemaphore(workers)
        super().__init__(*args, **kw)

    def process_request(self, request, client_address):
        if not self.slots.acquire(blocking=False):
            try:
                request.settimeout(1)
                request.sendall(BUSY_REPLY)
            except OSError:
                pass
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, client_address)
        except BaseException:  # the thread did not start, so it will not release its slot
            self.slots.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.slots.release()

    def handle_error(self, request, client_address):
        traceback.print_exc()  # the stdlib version prints the client address


def make_server(host, port, db_path, limiter=None, workers=MAX_WORKERS):
    init_db(db_path)
    server = SignupServer((host, port), Handler, workers=workers)
    server.db_path = str(db_path)
    server.limiter = limiter or RateLimiter()
    return server


# ---------------------------------------------------------------- CLI

def main(argv):
    cmd = argv[1] if len(argv) > 1 else "serve"
    db_path = os.environ.get("FAH_SIGNUP_DB") or str(Path(__file__).with_name("signups.db"))
    if cmd == "serve":
        host = os.environ.get("FAH_SIGNUP_HOST", "127.0.0.1")
        port = int(os.environ.get("FAH_SIGNUP_PORT", "8090"))
        server = make_server(host, port, db_path)
        signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
        print(f"Formal@Home sign-up service on http://{host}:{port}, database {db_path}", file=sys.stderr, flush=True)
        try:
            server.serve_forever()
        except (KeyboardInterrupt, SystemExit):
            pass
        finally:
            server.server_close()
        return 0
    if cmd == "export":
        init_db(db_path)
        export_csv(db_path, sys.stdout, raw="--raw" in argv[2:])
        return 0
    if cmd == "count":
        init_db(db_path)
        print(count_signups(db_path))
        return 0
    print(__doc__.strip(), file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
