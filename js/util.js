/* Shared helpers: element builder, number formats, tooltip, reveal-on-scroll,
   and one visibility helper that every loop and timer uses to pause offscreen. */
(function () {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkLight = window.matchMedia("(prefers-color-scheme: light)");

  function el(tag, attrs, children) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === "class") n.className = v;
        else if (k === "text") n.textContent = v;
        else if (k === "style") n.setAttribute("style", v);
        else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? "" : v);
      }
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }

  const SVGNS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    return n;
  }

  const nf = new Intl.NumberFormat("en-GB");
  const fmt = function (v) { return nf.format(Math.round(v)); };
  function compact(v) {
    if (v >= 1e6) return (v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
    if (v >= 1e3) return (v / 1e3).toFixed(v >= 1e4 ? 0 : 1).replace(/\.0$/, "") + "K";
    return String(v);
  }

  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  // One shared tooltip. Rows are built with textContent only. While it is shown for a
  // focused node, that node points at it with aria-describedby; Escape dismisses it.
  const tip = document.getElementById("tip");
  let tipOwner = null;
  function showTip(evt, parts) {
    tip.replaceChildren();
    parts.forEach(function (p) {
      const d = el("div", { class: p.cls, text: p.text });
      if (p.color) d.style.setProperty("--c", p.color);
      tip.appendChild(d);
    });
    tip.hidden = false;
    if (evt && (evt.type === "focus" || evt.type === "focusin") && evt.currentTarget) {
      if (tipOwner && tipOwner !== evt.currentTarget) tipOwner.removeAttribute("aria-describedby");
      tipOwner = evt.currentTarget;
      tipOwner.setAttribute("aria-describedby", "tip");
    }
    moveTip(evt);
  }
  function moveTip(evt) {
    if (tip.hidden) return;
    let x, y;
    if (evt && evt.clientX != null && evt.type !== "focus" && evt.type !== "focusin") { x = evt.clientX; y = evt.clientY; }
    else {
      const t = (evt && (evt.currentTarget || evt.target)) || document.activeElement;
      const r = t.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top;
    }
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let left = x + 14, top = y - h - 12;
    if (left + w > window.innerWidth - 8) left = x - w - 14;
    if (left < 8) left = 8;
    if (top < 8) top = y + 18;
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }
  function hideTip() {
    tip.hidden = true;
    if (tipOwner) { tipOwner.removeAttribute("aria-describedby"); tipOwner = null; }
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !tip.hidden) hideTip(); });

  // Attach hover + focus tooltip to a node; parts is a function returning rows.
  // opts.focusable === false: do not add a tab stop (the caller manages focus).
  function bindTip(node, parts, opts) {
    if (!(opts && opts.focusable === false) && !node.hasAttribute("tabindex")) node.setAttribute("tabindex", "0");
    const show = function (e) { showTip(e, parts()); };
    node.addEventListener("pointerenter", show);
    node.addEventListener("pointermove", moveTip);
    node.addEventListener("pointerleave", hideTip);
    node.addEventListener("focus", show);
    node.addEventListener("blur", hideTip);
  }

  // Reveal-on-scroll. onReveal callbacks run once when a node enters the viewport.
  const hasIO = "IntersectionObserver" in window;
  const io = hasIO ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      const cb = e.target.__onReveal;
      if (cb) { e.target.__onReveal = null; cb(); }
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
  function onReveal(node, cb) {
    if (!io) { node.classList.add("in"); if (cb) cb(); return; }
    if (cb) node.__onReveal = cb;
    io.observe(node);
  }

  // watch(node, cb): cb(on) runs whenever "node is near the viewport and the tab is
  // visible" changes. Returns { on } for polling from timers.
  function watch(node, cb, margin) {
    const st = { inView: !hasIO, on: false };
    const update = function () {
      const on = st.inView && !document.hidden;
      if (on === st.on) return;
      st.on = on;
      if (cb) cb(on);
    };
    if (hasIO) new IntersectionObserver(function (es) { st.inView = es[es.length - 1].isIntersecting; update(); }, { rootMargin: margin || "120px 0px" }).observe(node);
    document.addEventListener("visibilitychange", update);
    update();
    return st;
  }

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("on"); }, 2600);
  }

  function family(id) { return window.FAH_DEMO.families.find(function (x) { return x.id === id; }); }
  function famColor(id) {
    const f = family(id);
    if (f && f.id === "human") return "var(--s-human)";
    return f && f.slot ? "var(--s" + f.slot + ")" : "var(--s0)";
  }
  function famName(id) { const f = family(id); return f ? f.name : id; }
  function famChip(id) {
    const c = el("span", { class: "fam" }, [el("i"), famName(id)]);
    c.style.setProperty("--c", famColor(id));
    return c;
  }

  // Relative luminance of "#rrggbb" or "rgb(r, g, b)".
  function lum(c) {
    let v;
    const m = /rgba?\(([^)]+)\)/.exec(c);
    if (m) v = m[1].split(",").slice(0, 3).map(function (x) { return parseFloat(x) / 255; });
    else {
      const h = c.replace("#", "").match(/.{2}/g);
      if (!h) return 0.5;
      v = h.slice(0, 3).map(function (x) { return parseInt(x, 16) / 255; });
    }
    const l = v.map(function (x) { return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  }
  // Text colour with the higher contrast on background bg (always >= 4.58:1).
  function inkOn(bg) { const L = lum(bg); return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? "#0b0d14" : "#ffffff"; }

  window.FAH = { el, svg, fmt, compact, cssVar, showTip, moveTip, hideTip, bindTip, onReveal, watch, toast, reduced, darkLight, famColor, famName, famChip, lum, inkOn };
})();
