/* Early-access sign-up (index.html) and removal (privacy.html) forms.
   Standalone, so privacy.html can load it without the other scripts. Both forms post
   JSON to the small service in signup/, reached at /api through Caddy. */
(function () {
  "use strict";
  const MAX_INTEREST = 300;
  const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  const MSG = {
    emailEmpty: "Please enter your email address.",
    emailBad: "Please enter a full email address, such as name@example.org.",
    emailAscii: "This list cannot take addresses with accented or non-Latin letters yet. Please use another address.",
    role: "Please choose the option that describes you.",
    interest: "Please keep this to " + MAX_INTEREST + " characters or fewer.",
    consent: "Please tick the box to agree. We cannot keep your email without it.",
    busy: "Sending…",
    network: "We could not reach the sign-up service. Check your connection and try again.",
    rate: "Many people on your network have tried in the last few minutes. Please try again in ten minutes.",
    server: "Something went wrong on our side. Please try again later.",
    removed: "Done. If that address was on the list, it has been removed."
  };
  const fileCopy = location.protocol === "file:";

  // POST JSON and sort the outcome into ok, field error, unavailable or a message.
  function post(path, body) {
    const ctl = "AbortController" in window ? new AbortController() : null;
    const timer = ctl && setTimeout(function () { ctl.abort(); }, 10000);
    return fetch(path, {
      method: "POST", cache: "no-store", credentials: "same-origin", signal: ctl && ctl.signal,
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().then(function (data) { return { status: res.status, data: data }; },
                             function () { return { status: res.status, data: null }; });
    }, function () { return { status: 0, data: null }; })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        const d = r.data && typeof r.data === "object" ? r.data : null;
        if (d && d.ok === true) return { ok: true };
        if (!d) {
          if (r.status === 0) return { error: MSG.network };
          if (r.status === 404 || r.status === 405 || r.status === 501) return { unavailable: true };
          return { error: MSG.server };
        }
        if (r.status === 429) return { error: MSG.rate };
        if (r.status === 400 && d.field) return { field: d.field, error: d.error || MSG.server };
        return { error: r.status >= 500 ? MSG.server : (d.error || MSG.server) };
      });
  }

  // Before anyone fills in the form, check that this copy of the site has the service.
  // Resolves false only when nothing answers at /api, as on a plain static server. A
  // service that is down or a dropped connection resolves true: the form stays usable,
  // and a failed submit says to try again later.
  function probe() {
    return fetch("api/health", { cache: "no-store", headers: { "Accept": "application/json" } })
      .then(function (res) {
        if (res.status >= 500) return true;
        return res.json().then(function (d) { return !!(d && d.ok === true); }, function () { return false; });
      }, function () { return true; });
  }

  // Shared form plumbing: field errors, status line, busy state, unavailable state.
  function kit(form, notice) {
    const status = form.querySelector("[role=status]");
    const submit = form.querySelector("[type=submit]");
    const label = submit.querySelector(".su-btn-label");
    const idle = label.textContent;
    let busy = false;
    const k = {
      say: function (msg, kind) { status.textContent = msg || ""; status.dataset.kind = kind || ""; },
      error: function (controls, errEl, msg) {
        errEl.textContent = msg || "";
        controls.forEach(function (c) { if (msg) c.setAttribute("aria-invalid", "true"); else c.removeAttribute("aria-invalid"); });
        return !msg;
      },
      busy: function (on) {
        if (on === undefined) return busy;
        busy = on;
        form.setAttribute("aria-busy", String(on));
        submit.setAttribute("aria-disabled", String(on));
        submit.classList.toggle("is-busy", on);
        label.textContent = on ? MSG.busy : idle;
      },
      // When this follows a submit, the button that has focus is about to be disabled, so
      // move focus to the notice and screen readers read it out.
      unavailable: function (fromSubmit) {
        if (notice) notice.hidden = false;
        form.classList.add("is-off");
        form.querySelectorAll("input, textarea, button").forEach(function (n) { n.disabled = true; });
        k.say("");
        if (fromSubmit && notice) notice.focus();
      }
    };
    // Check at load, so the notice is in place before the form scrolls into view.
    if (fileCopy) k.unavailable();
    else probe().then(function (here) { if (!here) k.unavailable(); });
    return k;
  }

  function emailMessage(v) {
    if (!v) return MSG.emailEmpty;
    if (/[^\x00-\x7f]/.test(v)) return MSG.emailAscii;
    if (v.length > 254 || !EMAIL_RE.test(v)) return MSG.emailBad;
    return "";
  }

  /* ---------------- sign-up ---------------- */
  function signup(form) {
    const k = kit(form, document.getElementById("su-unavail"));
    const email = form.elements.email, interest = form.elements.interest, consent = form.elements.consent;
    const roles = Array.prototype.slice.call(form.querySelectorAll("input[name=role]"));
    const count = document.getElementById("su-interest-count");
    const errs = {
      email: document.getElementById("su-email-err"), role: document.getElementById("su-role-err"),
      interest: document.getElementById("su-interest-err"), consent: document.getElementById("su-consent-err")
    };
    const done = document.getElementById("su-done"), intro = document.getElementById("su-intro");
    const touched = {};

    const checks = {
      email: function () { return k.error([email], errs.email, emailMessage(email.value.trim())); },
      role: function () { return k.error(roles, errs.role, roles.some(function (r) { return r.checked; }) ? "" : MSG.role); },
      interest: function () { return k.error([interest], errs.interest, interest.value.length > MAX_INTEREST ? MSG.interest : ""); },
      consent: function () { return k.error([consent], errs.consent, consent.checked ? "" : MSG.consent); }
    };
    const focusOf = { email: email, role: roles[0], interest: interest, consent: consent };

    email.addEventListener("blur", function () { if (email.value.trim()) { touched.email = true; checks.email(); } });
    email.addEventListener("input", function () { if (touched.email) checks.email(); });
    roles.forEach(function (r) { r.addEventListener("change", checks.role); });
    consent.addEventListener("change", checks.consent);
    interest.addEventListener("input", function () {
      count.textContent = interest.value.length + "/" + MAX_INTEREST;
      checks.interest();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (k.busy()) return;
      k.say("");
      touched.email = true;
      const bad = Object.keys(checks).filter(function (name) { return !checks[name](); });
      if (bad.length) { focusOf[bad[0]].focus(); return; }
      if (fileCopy) { k.unavailable(true); return; }
      const role = roles.filter(function (r) { return r.checked; })[0].value;
      k.busy(true);
      post("api/signup", {
        email: email.value.trim(), role: role, interest: interest.value.trim(),
        consent: consent.checked, fah_hp_note: form.elements.fah_hp_note.value
      }).then(function (r) {
        k.busy(false);
        if (r.ok) {
          document.getElementById("su-done-email").textContent = email.value.trim();
          form.hidden = true;
          if (intro) intro.hidden = true;
          done.hidden = false;
          document.getElementById("su-done-h").focus();
        } else if (r.unavailable) {
          k.unavailable(true);
        } else if (r.field && errs[r.field]) {
          k.error(r.field === "role" ? roles : [focusOf[r.field]], errs[r.field], r.error);
          focusOf[r.field].focus();
        } else {
          k.say(r.error, "error");
        }
      });
    });
  }

  /* ---------------- removal ---------------- */
  function removal(form) {
    const k = kit(form, document.getElementById("rm-unavail"));
    const email = form.elements.email, err = document.getElementById("rm-email-err");
    email.addEventListener("input", function () { if (email.getAttribute("aria-invalid")) k.error([email], err, emailMessage(email.value.trim())); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (k.busy()) return;
      k.say("");
      if (!k.error([email], err, emailMessage(email.value.trim()))) { email.focus(); return; }
      if (fileCopy) { k.unavailable(true); return; }
      k.busy(true);
      post("api/unsubscribe", { email: email.value.trim() }).then(function (r) {
        k.busy(false);
        if (r.ok) { email.value = ""; k.say(MSG.removed, "ok"); }
        else if (r.unavailable) k.unavailable(true);
        else k.say(r.error, "error");
      });
    });
  }

  const s = document.getElementById("signup"), r = document.getElementById("remove-form");
  if (s) signup(s);
  if (r) removal(r);
})();
