# Early-access list

**Switched off on 22 Dec 2026, with no sign-ups.** The pages no longer have the forms. This file is
kept in case the list is wanted again.

A small service that keeps the Formal@Home early-access list. The sign-up form at the bottom of
`index.html` and the removal form on `privacy.html` talk to it through `/api`. It is one Python
file, `app.py`, that uses only the standard library and saves to SQLite. It sends no emails. It is
a list to export later.

## What it stores

One row per email address, with the role picked, the optional answer about fields or papers, the
version of the privacy note the person agreed to, and when they joined and last updated their
entry, in UTC. Signing up again with the same address updates the role and answer and keeps the
first join date. Addresses are unique regardless of letter case, and the domain is stored in lower
case.

The service does not store IP addresses or user agents. Its request log has the method, the path
without any query string and the status, and nothing else. The rate limit allows 40 requests per 10
minutes from each client address, because a campus or company network can share one address. It
counts an IPv6 client by its /64 network. It keeps a salted hash of the address in memory only,
and clears it at the first clean-up after its 10 minutes are up, which runs on a
later request, or on restart.

Caddy's error log would otherwise record visitors' IP addresses and headers, for example when
the service is down and Caddy answers 502. The global `log` block in `Caddyfile.snippet` removes
those fields, and the privacy note relies on it.

A deleted entry is overwritten in the database file at once, because the database uses a rollback
journal with `secure_delete` on.
Copies in old exports or server backups are not, so delete exports after use.

Nobody confirms their address, so anyone can add someone else's. The first email sent to the list
should therefore ask each person to confirm, and anyone who does not should be removed.

## API

| Request | Body | Reply |
| --- | --- | --- |
| `POST /api/signup` | `email`; `role`, one of `mathematician`, `agents` or `both`; `interest`, optional and up to 300 characters; `consent`, which must be true; `fah_hp_note`, a honeypot that must be empty | `{"ok": true}`, or `{"ok": false, "error": "...", "field": "..."}` with status 400 |
| `POST /api/unsubscribe` | `email` | always `{"ok": true}` |
| `GET /api/health` | | `{"ok": true}` |

Bodies can be JSON or form-encoded, up to 4 KB. New and existing addresses get the same reply, so
the service never reveals whether an address is on the list. A filled honeypot gets a success
reply and nothing is stored, and the service logs one line saying so, without any client
detail. The honeypot has a made-up name, so browser autofill leaves it alone.

A browser post made by another site's page gets 403. The service checks `Sec-Fetch-Site`, or
`Origin` against `Host` in older browsers. Tools such as curl send neither header and are
allowed.

Other status codes are 404 for an unknown path, 405 for the wrong method, 408 when the body takes
more than 10 seconds to reach the service (behind Caddy, the clock starts after Caddy has
buffered the whole body), 411 without a Content-Length, 413 for a body over 4 KB, 415 for
another content type, 429 when the rate limit is reached, 500 for a fault in the service and 503
when 32 requests are already being handled.

## Run it locally

```bash
cd /home/dan/Build/FormalAtHome
python3 signup/app.py                    # listens on 127.0.0.1:8090, saves to signup/signups.db
python3 -m unittest signup/test_app.py   # tests use a free port and a temporary database
```

`FAH_SIGNUP_HOST`, `FAH_SIGNUP_PORT` and `FAH_SIGNUP_DB` change the address, port and database
file. The static site needs a proxy that sends `/api/*` to the service. Without one, the form says
that sign-up is not available in this copy. The browser console then shows a 404 for
`api/health`. That is the form checking for the service, not a bug.

## Deploy

Caddy already serves the static site. These steps add the service beside it. Run them as root on
the server.

1. Copy the service and create its user.

   ```bash
   useradd --system --no-create-home --shell /usr/sbin/nologin fahsignup
   install -D -m 644 signup/app.py /opt/formalathome-signup/app.py
   install -m 644 signup/formalathome-signup.service /etc/systemd/system/
   ```

2. Start it and check it answers.

   ```bash
   systemctl daemon-reload
   systemctl enable --now formalathome-signup
   curl -s http://127.0.0.1:8090/api/health
   ```

   The database is created on first start at `/var/lib/formalathome/signups.db`.

3. Make the two changes in `Caddyfile.snippet` to `/etc/caddy/Caddyfile`. One is the global `log`
   block, and the other is the two `handle` blocks in the Formal@Home site block. Check, reload
   and test.

   ```bash
   grep -n 'log' /etc/caddy/Caddyfile   # expect only the global "log default" block
   caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
   systemctl reload caddy
   curl -s https://<site>/api/health
   ```

Keep the `log` directive out of that site block, or Caddy will write visitors' IP addresses to disk.
When you copy the static site to the web root, leave `signup/` out, as the main README shows, so a
local test database never ends up on the public site.

To update the service later, repeat the `install` line for `app.py` and run
`systemctl restart formalathome-signup`.

## Export

Run these as the service user, so any files SQLite creates beside the database keep the right
owner.

```bash
sudo -u fahsignup env FAH_SIGNUP_DB=/var/lib/formalathome/signups.db python3 /opt/formalathome-signup/app.py count
(umask 077; sudo -u fahsignup env FAH_SIGNUP_DB=/var/lib/formalathome/signups.db python3 /opt/formalathome-signup/app.py export > /root/signups.csv)
```

The `umask` keeps the file readable by root only. Delete it once you have used it, because the
privacy note promises that removal is final.

The CSV has the columns `email`, `role`, `interest`, `consent_version`, `created_at` and
`updated_at`. A cell that starts with `=`, `+`, `-` or `@` gets a leading `'`, so a spreadsheet
shows it as text rather than running it as a formula. For a mail tool, use `export --raw`, which
leaves every cell as stored.

If the privacy note changes, change `CONSENT_VERSION` in `app.py` to the new date.

## Retention

The privacy note promises to delete the whole list after the launch email, or within two years
if the launch has not happened by then. The list opened on 28 Nov 2026, so the latest deletion
date is 28 Nov 2028. To retire the list:

1. Remove the `handle /api/*` block from the Caddy site block and reload Caddy, so the form
   stops accepting sign-ups. The form then says sign-up is not available.
2. Stop the service: `systemctl disable --now formalathome-signup`.
3. Delete the database and any exports: `rm -r /var/lib/formalathome` and every CSV made with
   the export command above.
4. Delete any Hetzner backups or snapshots of the server taken while the list existed, and check
   that they are gone before the deadline. Snapshots stay until someone deletes them. Backups
   rotate out only after seven newer backups succeed, so check the list in the Hetzner console.
