/* Boot: run each part on its own so one failure cannot blank the page. */
(function () {
  "use strict";
  // ?debug collects errors into <html data-errors> so a headless --dump-dom run can see them.
  const debug = /[?&]debug\b/.test(location.search);
  const errs = [];
  function note(msg) { errs.push(msg); if (debug) document.documentElement.setAttribute("data-errors", errs.join(" | ")); }
  window.addEventListener("error", function (e) { note(e.message + " @" + (e.filename || "").split("/").pop() + ":" + e.lineno); });
  if (debug) {
    document.documentElement.setAttribute("data-errors", "none");
    // Report anything wider than the viewport (would cause sideways scroll).
    setTimeout(function () {
      const vw = document.documentElement.clientWidth, wide = [];
      document.querySelectorAll("body *").forEach(function (n) {
        const r = n.getBoundingClientRect();
        if (r.width && r.right > vw + 1 && !n.closest(".timeline, .table-wrap, .code-tabs, .code, .quick, .lean-ex, .table-view-wrap, .nav-links, .aurora, #tip, #toast")) wide.push((n.id || n.className || n.tagName) + ":" + Math.round(r.right));
      });
      const report = vw + " | " + wide.slice(0, 12).join(", ") + " | errors: " + (errs.join(" ; ") || "none");
      document.documentElement.setAttribute("data-wide", report);
      if (window.parent !== window) window.parent.postMessage({ fah: report }, "*");
    }, 2500);
  }
  function safe(name, fn) {
    try { fn(); } catch (e) { console.error("Formal@Home: " + name + " failed", e); note(name + ": " + e.message); }
  }
  safe("hero", function () { window.FAH_HERO.init(); });
  safe("charts", function () { window.FAH_CHARTS.init(); });
  safe("live", function () { window.FAH_LIVE.init(); });
  safe("sections", function () { window.FAH_SECTIONS.init(); });

  // Reveal everything marked .reveal (charts register their own callbacks first).
  document.querySelectorAll(".reveal").forEach(function (n) { if (!n.__onReveal) window.FAH.onReveal(n); });

  // Highlight the nav link for the section in view; on narrow screens, where the links
  // are a scrolling strip, keep the active one in sight.
  const links = new Map(), strip = document.getElementById("nav-links");
  document.querySelectorAll(".nav-links a").forEach(function (a) { links.set(a.getAttribute("href").slice(1), a); });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); });
        const a = links.get(e.target.id);
        if (!a) return;
        a.classList.add("active"); a.setAttribute("aria-current", "true");
        if (strip.scrollWidth > strip.clientWidth) {
          const li = a.parentElement, left = li.offsetLeft - strip.offsetLeft;
          if (left < strip.scrollLeft || left + li.offsetWidth > strip.scrollLeft + strip.clientWidth)
            strip.scrollTo({ left: Math.max(0, left - 24), behavior: window.FAH.reduced.matches ? "auto" : "smooth" });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("#top, main section[id]").forEach(function (s) { io.observe(s); });   // #top has no link: clears the highlight
  }
})();
