/* Charts: dot field, real stat tiles, domain bars, arXiv columns, Annals bars,
   lines-of-Lean dot plot, review heatmap, throughput line. */
(function () {
  "use strict";
  const { el, svg, fmt, compact, cssVar, bindTip, onReveal, watch, showTip, hideTip, inkOn } = window.FAH;
  const R = window.FAH_REAL, D = window.FAH_DEMO;
  const narrow = window.matchMedia("(max-width: 640px)");

  /* ---------------- dot field ----------------
     The 5,000 grey dots (and the rings) are drawn once into an offscreen layer, and
     redrawn only on resize or a colour-scheme change. Each frame blits that layer and
     draws the 10 lit dots on top. The loop runs only while the canvas is on screen. */
  function dotField() {
    const c = document.getElementById("dot-field");
    if (!c) return;
    const ctx = c.getContext("2d");
    const L = R.literature, share = L.share, N = 5000;
    const perDot = Math.round(L.zbmath.value / N);
    const LIT = Math.round(share.centre / 100 * N), RING = Math.round((share.high - share.centre) / 100 * N);

    // Text that depends on the data lives here, so the numbers cannot drift apart.
    document.getElementById("gap-share").textContent = "~" + share.centre + "%";
    document.getElementById("gap-sub").replaceChildren(
      "Range " + share.low + "–" + share.high + "%. Out of ", el("strong", { text: fmt(L.zbmath.value) }), " documents in zbMATH Open. ",
      el("a", { class: "src", href: L.zbmath.src, target: "_blank", rel: "noopener", text: "source" }));
    document.getElementById("dot-caption").textContent = "Each dot ≈ " + fmt(perDot) + " papers. Hover the lit dots.";
    c.setAttribute("aria-label", "A field of " + fmt(N) + " dots, each standing for about " + fmt(perDot) + " papers. " + LIT +
      " dots are lit for the central estimate of " + share.centre + " percent, and " + RING + " more are ringed for the upper end of " + share.high + " percent.");

    const rnd = D.rng(42);
    const lit = new Set(), ring = new Set();
    while (lit.size < LIT) lit.add(Math.floor(rnd() * N));
    while (ring.size < RING) { const k = Math.floor(rnd() * N); if (!lit.has(k)) ring.add(k); }
    const layer = document.createElement("canvas"), lctx = layer.getContext("2d");
    let cols = 100, cell = 6, W = 0, H = 0, ox = 0, r = 1.2, dpr = 1, colors = {};
    let progress = 0, t0 = 0, raf = 0, tm = 0, revealed = false;

    function readColors() { colors = { off: cssVar("--muted"), a: cssVar("--acc-a"), b: cssVar("--acc-b") }; }
    function pos(i) { return [(i % cols) * cell + cell / 2 + ox, Math.floor(i / cols) * cell + cell / 2]; }
    function layout() {
      W = c.getBoundingClientRect().width;
      if (!W) return;
      cell = W > 560 ? Math.max(5, W / 100) : Math.max(4.6, W / 64);
      cols = Math.floor(W / cell);
      ox = (W - cols * cell) / 2;
      H = Math.ceil(N / cols) * cell;
      r = Math.max(1.2, cell * 0.26);
      c.style.height = H + "px";
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = layer.width = Math.round(W * dpr); c.height = layer.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawLayer();
    }
    function drawLayer() {
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.clearRect(0, 0, W, H);
      lctx.fillStyle = colors.off; lctx.globalAlpha = 0.38;
      lctx.beginPath();
      for (let i = 0; i < N; i++) {
        if (lit.has(i) || ring.has(i)) continue;
        const p = pos(i); lctx.moveTo(p[0] + r, p[1]); lctx.arc(p[0], p[1], r, 0, 6.283);
      }
      lctx.fill();
      lctx.globalAlpha = 1; lctx.strokeStyle = colors.a; lctx.lineWidth = 1.5;
      lctx.beginPath();
      ring.forEach(function (i) { const p = pos(i); lctx.moveTo(p[0] + r + 1.4, p[1]); lctx.arc(p[0], p[1], r + 1.4, 0, 6.283); });
      lctx.stroke();
    }
    function frame(now) {
      ctx.clearRect(0, 0, W, H);
      if (progress <= 0 || !layer.width || !layer.height) return;   // not laid out yet
      if (progress < 1) {
        // Fill in row by row: clip the static layer to the dots shown so far.
        const shown = Math.floor(progress * N), full = Math.floor(shown / cols), rem = shown % cols;
        ctx.save(); ctx.beginPath();
        ctx.rect(0, 0, W, full * cell); ctx.rect(0, full * cell, ox + rem * cell, cell);
        ctx.clip(); ctx.drawImage(layer, 0, 0, W, H); ctx.restore();
        return;
      }
      ctx.drawImage(layer, 0, 0, W, H);
      const tw = (now - t0) / 1000;
      let k = 0;
      ctx.fillStyle = colors.b; ctx.shadowColor = colors.b;
      lit.forEach(function (i) {
        const p = pos(i);
        const g = FAH.reduced.matches ? 1 : 0.65 + 0.35 * Math.sin(tw * 2 + k++);
        ctx.shadowBlur = 12 * g;
        ctx.beginPath(); ctx.arc(p[0], p[1], r + 1.6, 0, 6.283); ctx.fill();
      });
      ctx.shadowBlur = 0;
    }
    function loop(now) {
      raf = 0;
      if (!vis.on) return;
      progress = Math.min(1, (now - t0) / 700);   // time-based, so 120 Hz screens are not faster
      frame(now);
      if (FAH.reduced.matches) return;
      if (progress < 1) raf = requestAnimationFrame(loop);
      else tm = setTimeout(function () { tm = 0; raf = requestAnimationFrame(loop); }, 66);   // twinkle at ~15 fps
    }
    function stop() { cancelAnimationFrame(raf); clearTimeout(tm); raf = tm = 0; }
    function start() {
      if (!revealed) return;
      if (FAH.reduced.matches) { stop(); progress = 1; frame(performance.now()); return; }
      if (!raf && !tm) raf = requestAnimationFrame(loop);
    }

    readColors(); layout();
    const vis = watch(c, function (on) { on ? start() : stop(); });
    if (FAH.reduced.matches) { progress = 1; frame(0); }
    onReveal(c, function () { revealed = true; t0 = performance.now(); start(); });
    FAH.reduced.addEventListener("change", start);
    FAH.darkLight.addEventListener("change", function () { readColors(); drawLayer(); frame(performance.now()); });
    if ("ResizeObserver" in window) {
      let lastW = W;
      new ResizeObserver(function () {
        const w = c.getBoundingClientRect().width;
        if (Math.abs(w - lastW) < 0.5) return;
        lastW = w; layout(); frame(performance.now());
      }).observe(c.parentElement);
    }
    c.addEventListener("pointermove", function (e) {
      const rect = c.getBoundingClientRect();
      const x = e.clientX - rect.left - ox, y = e.clientY - rect.top;
      const i = Math.floor(y / cell) * cols + Math.floor(x / cell);
      if (i < 0 || i >= N || x < 0 || x >= cols * cell) { hideTip(); return; }
      const kind = lit.has(i) ? "lit" : ring.has(i) ? "ring" : "off";
      showTip(e, [
        { cls: "tv", text: "≈" + fmt(perDot) + " papers" },
        { cls: "tn", text: kind === "lit" ? "with a formal artefact (central estimate)" : kind === "ring" ? "would be formalised at the upper estimate, " + share.high + "%" : "no formal version" },
        { cls: "tx", text: "Estimate. Dot " + fmt(i + 1) + " of " + fmt(N) }
      ]);
    });
    c.addEventListener("pointerleave", hideTip);
  }

  /* ---------------- real stat tiles ---------------- */
  function realTiles() {
    const host = document.getElementById("real-tiles");
    R.tiles.forEach(function (t) {
      const meter = t.meter != null ? el("div", { class: "meter", role: "img", "aria-label": Math.round(t.meter * 1000) / 10 + "%" }, [el("i")]) : null;
      const tile = el("div", { class: "tile glass reveal" }, [
        el("div", { class: "tl", text: t.label }),
        el("div", { class: "tv", text: t.value }),
        meter,
        el("div", { class: "ts", text: t.sub + " " }, [el("a", { class: "src", href: t.src, target: "_blank", rel: "noopener", text: "source" })])
      ]);
      host.appendChild(tile);
      onReveal(tile, function () { if (meter) meter.firstChild.style.width = Math.max(1, t.meter * 100) + "%"; });
    });
  }

  // Toggle buttons in a .seg or .chips group: exactly one pressed.
  function pressOne(buttons, on) { buttons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === on)); }); }

  /* ---------------- domain bars (FLIP reorder on metric change) ---------------- */
  const metrics = {
    est: { max: 2, ticks: [0, 0.5, 1, 1.5, 2], tick: function (v) { return v + "%"; },
      title: "Share of all papers with a formal version, by field",
      sub: "Whole-literature estimate, with its range where one was given.", tag: "est",
      note: "Derived from a few thousand to ~15,000 papers with any formal artefact, scaled per field by each field's 2026 arXiv Lean rate. Confidence is low; the numerator is the weakest number here.",
      val: function (d) { return d.est; }, label: function (d) { return (d.lt ? "<" + d.lt : d.est) + "%"; } },
    arxiv: { max: 2.3, ticks: [0, 0.5, 1, 1.5, 2], tick: function (v) { return v + "%"; },
      title: "New arXiv papers in 2026 whose abstract mentions Lean",
      sub: "Measured share of 2026 listings per field; a lower bound.", tag: "real",
      note: "Measured from arXiv listings (cross-lists included). Mathematical physics and information theory were not measured: arXiv files them under math-ph and cs.IT.",
      val: function (d) { return d.arxiv; }, label: function (d) { return d.arxiv == null ? "not measured" : d.arxiv + "%"; } },
    docs: { max: 1400000, ticks: [0, 400000, 800000, 1200000], tick: compact,
      title: "Size of each field's literature",
      sub: "zbMATH documents with any classification in the field (papers count in several fields).", tag: "real",
      note: "Counts overlap. Divide by about 1.44 for distinct papers. Total: " + fmt(R.literature.zbmath.value) + " distinct documents.",
      val: function (d) { return d.docs; }, label: function (d) { return compact(d.docs); } }
  };
  function tagNode(kind) {
    return kind === "est" ? el("span", { class: "est-tag", text: "estimate" }) : el("span", { class: "real-tag", text: "real numbers" });
  }
  function domainBars() {
    const host = document.getElementById("domain-bars");
    const rows = new Map();
    const axis = el("div", { class: "axis-row", "aria-hidden": "true" }, [el("span"), el("div", { class: "ticks" })]);
    R.domains.forEach(function (d) {
      const bar = el("div", { class: "hb" }), wh = el("div", { class: "hw" }), v = el("div", { class: "hv" });
      const row = el("div", { class: "hbar", role: "listitem" }, [el("div", { class: "hl", text: d.name }), el("div", { class: "ht" }, [bar, wh, v])]);
      row.__bar = bar; row.__wh = wh; row.__v = v;
      bindTip(row, function () {
        const out = [{ cls: "tv", text: metrics[current].label(d) }, { cls: "tn", text: d.name }];
        out.push({ cls: "tx", text: "Estimate, all papers: " + metrics.est.label(d) + (d.lo ? " (range " + d.lo + "–" + d.hi + "%)" : "") + " · confidence " + d.conf });
        out.push({ cls: "tx", text: "arXiv 2026 Lean rate: " + metrics.arxiv.label(d) + " · zbMATH docs: " + compact(d.docs) });
        if (d.annals) out.push({ cls: "tx", text: "Annals statements: " + d.annals });
        return out;
      });
      rows.set(d.name, row);
      host.appendChild(row);
    });
    host.appendChild(axis);
    let current = "est", revealed = false;

    function render(m, animate) {
      current = m;
      const M = metrics[m];
      document.getElementById("domain-title").textContent = M.title;
      document.getElementById("domain-sub").replaceChildren(M.sub + " ", tagNode(M.tag));
      document.getElementById("domain-note").textContent = M.note;
      const order = R.domains.slice().sort(function (a, b) {
        const va = M.val(a), vb = M.val(b);
        if (va == null) return 1; if (vb == null) return -1; return vb - va;
      });
      const first = new Map();
      if (animate) rows.forEach(function (r, k) { first.set(k, r.getBoundingClientRect().top); });
      order.forEach(function (d) { host.insertBefore(rows.get(d.name), axis); });
      order.forEach(function (d) {
        const r = rows.get(d.name), v = M.val(d);
        r.__v.replaceChildren(M.label(d), m === "est" && d.lo != null ? el("span", { class: "rng", text: "range " + d.lo + "–" + d.hi + "%" }) : "");
        r.__v.classList.toggle("na", v == null);
        r.__bar.classList.toggle("na", v == null);
        r.__bar.style.width = revealed && v != null ? Math.max(0.6, (v / M.max) * 100) + "%" : "0";
        // On phones the range whisker is hidden, so the label follows the bar.
        const tipAt = v == null ? 0 : Math.max(v, m === "est" && d.hi && !narrow.matches ? d.hi : 0) / M.max * 100;
        r.__v.style.left = revealed ? tipAt + "%" : "0";
        const showW = m === "est" && d.lo != null;
        r.classList.toggle("show", showW && revealed);
        if (showW) { r.__wh.style.left = (d.lo / M.max) * 100 + "%"; r.__wh.style.width = ((d.hi - d.lo) / M.max) * 100 + "%"; }
        r.setAttribute("aria-label", d.name + ": " + M.label(d) + (showW ? ", range " + d.lo + " to " + d.hi + "%" : ""));
      });
      const ticks = axis.querySelector(".ticks");
      ticks.replaceChildren();
      M.ticks.forEach(function (t) { const s = el("span", { text: M.tick(t) }); s.style.left = (t / M.max) * 100 + "%"; ticks.appendChild(s); });
      if (animate && !FAH.reduced.matches) {
        rows.forEach(function (r, k) {
          const dy = first.get(k) - r.getBoundingClientRect().top;
          if (!dy) return;
          r.style.transition = "none"; r.style.transform = "translateY(" + dy + "px)";
          requestAnimationFrame(function () { requestAnimationFrame(function () { r.style.transition = ""; r.style.transform = ""; }); });
        });
      }
    }
    function table() {
      const t = el("table", {}, [
        el("thead", {}, [el("tr", {}, ["Field", "Estimate, all papers", "Range", "arXiv 2026 Lean rate", "zbMATH docs", "Confidence"].map(function (h, i) { return el("th", { class: i ? "num" : null, text: h }); }))]),
        el("tbody", {}, R.domains.map(function (d) {
          return el("tr", {}, [d.name, metrics.est.label(d), d.lo ? d.lo + "–" + d.hi + "%" : "–", metrics.arxiv.label(d), fmt(d.docs), d.conf]
            .map(function (c, i) { return el("td", { class: i ? "num" : null, text: String(c) }); }));
        }))
      ]);
      document.getElementById("domain-table").replaceChildren(t);
    }
    render("est", false);
    table();
    narrow.addEventListener("change", function () { render(current, false); });
    onReveal(host, function () { revealed = true; render(current, false); });
    const btns = Array.from(document.querySelectorAll("#domain-card .seg button"));
    btns.forEach(function (b) {
      b.addEventListener("click", function () { pressOne(btns, b); render(b.dataset.metric, true); });
    });
  }

  /* ---------------- arXiv Lean columns ---------------- */
  function leanCols() {
    const host = document.getElementById("lean-cols");
    const max = Math.max.apply(null, R.arxivLean.years.map(function (y) { return y.n; }));
    const xs = el("div", { class: "col-x", "aria-hidden": "true" });
    const cols = R.arxivLean.years.map(function (y) {
      const b = el("div", { class: "cb" });
      const col = el("div", { class: "col", role: "img", "aria-label": y.year.replace("*", " to 27 November") + ": " + y.n + " papers" }, [el("div", { class: "cv", text: fmt(y.n) }), b]);
      bindTip(col, function () { return [{ cls: "tv", text: fmt(y.n) + " papers" }, { cls: "tn", text: "arXiv maths, " + y.year.replace("*", " (to 27 Nov)") }, { cls: "tx", text: "Abstract mentions \"Lean\"; by announced date" }]; });
      host.appendChild(col);
      xs.appendChild(el("span", { text: y.year }));
      return { b, n: y.n };
    });
    host.after(xs);
    onReveal(host, function () { cols.forEach(function (c) { c.b.style.height = Math.max(2, (c.n / max) * 100) + "%"; }); });
  }

  /* ---------------- Annals bars ---------------- */
  function annalsBars() {
    const host = document.getElementById("annals-bars");
    const max = 0.8;
    const bars = R.annals.rows.map(function (r) {
      const pct = r[2] / r[1];
      const bar = el("div", { class: "hb" });
      const v = el("div", { class: "hv", text: Math.round(pct * 100) + "%" });
      const row = el("div", { class: "hbar", role: "listitem", "aria-label": r[0] + ": " + Math.round(pct * 100) + "%, " + r[2] + " of " + r[1] + " papers" }, [
        el("div", { class: "hl", text: r[0] + " (n=" + r[1] + ")" }), el("div", { class: "ht" }, [bar, v])
      ]);
      bindTip(row, function () { return [{ cls: "tv", text: Math.round(pct * 100) + "%" }, { cls: "tn", text: r[0] }, { cls: "tx", text: r[2] + " of " + r[1] + " Annals papers have the main theorem stated in Lean" }]; });
      host.appendChild(row);
      return { bar, v, pct };
    });
    const axis = el("div", { class: "axis-row", "aria-hidden": "true" }, [el("span"), el("div", { class: "ticks" })]);
    [0, 0.2, 0.4, 0.6, 0.8].forEach(function (t) {
      const s = el("span", { text: Math.round(t * 100) + "%" }); s.style.left = (t / max) * 100 + "%";
      if (t === max) s.style.transform = "translateX(-100%)";
      axis.querySelector(".ticks").appendChild(s);
    });
    host.appendChild(axis);
    // A zero gets no bar at all, so it does not read as a small value.
    onReveal(host, function () { bars.forEach(function (b) { b.bar.style.width = b.pct ? Math.max(0.6, (b.pct / max) * 100) + "%" : "0"; b.v.style.left = (b.pct / max) * 100 + "%"; }); });
  }

  /* ---------------- lines of Lean, log dot plot (each row is a link) ---------------- */
  function sizes() {
    const host = document.getElementById("sizes");
    const lo = 4, hi = 8;
    const px = function (v) { return ((Math.log10(v) - lo) / (hi - lo)) * 100; };
    const items = R.sizes.map(function (s) {
      const d = el("div", { class: "d" + (s.primary ? "" : " hollow") });
      const stem = el("div", { class: "stem" });
      const lab = el("div", { class: "dv" + (px(s.lines) > 82 ? " flip" : ""), text: compact(s.lines) });
      const track = el("div", { class: "dp-t", "aria-hidden": "true" }, [stem, d, lab]);
      track.style.background = "linear-gradient(to right, var(--grid) 1px, transparent 1px) 0 0 / 25% 100%";
      const row = el("a", { class: "dp-row", href: s.src, target: "_blank", rel: "noopener",
        "aria-label": s.name + ": about " + compact(s.lines) + " lines" + (s.primary ? "" : ", unconfirmed") + ". Opens the source." }, [el("div", { class: "dp-l", text: s.name }), track]);
      bindTip(row, function () { return [{ cls: "tv", text: "≈" + fmt(s.lines) + " lines" }, { cls: "tn", text: s.name }, { cls: "tx", text: s.note }, { cls: "tx", text: s.primary ? "Project's own page" : "Secondary report, unconfirmed" }]; }, { focusable: false });
      host.appendChild(row);
      return { d, stem, lab, p: px(s.lines) };
    });
    const axis = el("div", { class: "dp-axis", "aria-hidden": "true" }, [el("span"), el("div", { class: "ticks" })]);
    ["10K", "100K", "1M", "10M", "100M"].forEach(function (t, i) { const s = el("span", { text: t }); s.style.left = i * 25 + "%"; if (i === 0) s.style.transform = "none"; if (i === 4) s.style.transform = "translateX(-100%)"; axis.lastChild.appendChild(s); });
    host.appendChild(axis);
    onReveal(host, function () {
      items.forEach(function (it, i) {
        setTimeout(function () { it.d.style.left = it.p + "%"; it.lab.style.left = it.p + "%"; it.stem.style.width = it.p + "%"; }, FAH.reduced.matches ? 0 : i * 80);
      });
    });
  }

  /* ---------------- review heatmap (ARIA grid, one tab stop, arrow keys) ---------------- */
  function heatmap() {
    const host = document.getElementById("heatmap");
    const fams = D.families, F = fams.length;
    let mode = "reviews";
    const head = el("div", { class: "hm-row", role: "row" }, [el("div", { class: "hm-corner", role: "columnheader", "aria-label": "Author family by reviewer family", text: "author ↓ · reviewer →" })]);
    fams.forEach(function (f) { head.appendChild(el("div", { class: "hm-cl", role: "columnheader", text: f.name })); });
    host.appendChild(head);
    const cells = [], grid = [];
    fams.forEach(function (a, i) {
      const rl = el("div", { class: "hm-rl", role: "rowheader" }, [el("i"), a.name]);
      rl.style.setProperty("--c", FAH.famColor(a.id));
      const row = el("div", { class: "hm-row", role: "row" }, [rl]);
      grid.push([]);
      fams.forEach(function (v, j) {
        const cell = D.matrix[i][j];
        const n = el("div", { class: "hm-c" + (cell ? "" : " x"), role: "gridcell", tabindex: "-1" });
        n.style.transitionDelay = FAH.reduced.matches ? "0s" : ((i + j) * 0.03) + "s";
        if (cell) {
          bindTip(n, function () {
            return [
              { cls: "tv", text: mode === "reviews" ? fmt(cell.reviews) + " reviews" : cell.agree + "% matched" },
              { cls: "tn", text: a.name + " statements, reviewed by " + v.name },
              { cls: "tx", text: mode === "reviews" ? cell.agree + "% matched the final decision" : fmt(cell.reviews) + " reviews in total" },
              { cls: "tx", text: "Demo data" }
            ];
          }, { focusable: false });
          cells.push({ n, cell, a, v });
        } else {
          n.setAttribute("aria-label", a.name + " reviewing " + v.name + ": not allowed, same family");
          bindTip(n, function () { return [{ cls: "tv", text: "Not allowed" }, { cls: "tn", text: a.name + " cannot review " + v.name }, { cls: "tx", text: "Same model family, so the same blind spots" }]; }, { focusable: false });
        }
        grid[i].push(n);
        row.appendChild(n);
      });
      host.appendChild(row);
    });
    // Roving tab stop.
    let fr = 0, fc = 1;
    grid[fr][fc].tabIndex = 0;
    host.addEventListener("keydown", function (e) {
      const moves = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] };
      let r = fr, c = fc;
      if (moves[e.key]) { r += moves[e.key][0]; c += moves[e.key][1]; }
      else if (e.key === "Home") c = 0;
      else if (e.key === "End") c = F - 1;
      else return;
      e.preventDefault();
      r = Math.max(0, Math.min(F - 1, r)); c = Math.max(0, Math.min(F - 1, c));
      grid[fr][fc].tabIndex = -1; fr = r; fc = c;
      grid[fr][fc].tabIndex = 0; grid[fr][fc].focus();
    });
    host.addEventListener("focusin", function (e) {
      grid.forEach(function (row, i) { const j = row.indexOf(e.target); if (j >= 0) { grid[fr][fc].tabIndex = -1; fr = i; fc = j; e.target.tabIndex = 0; } });
    });

    function bins() {
      const vals = cells.map(function (c) { return mode === "reviews" ? c.cell.reviews : c.cell.agree; });
      const lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
      if (mode === "reviews") {
        // log bins: review counts span two orders of magnitude
        const L = Math.log(lo), H = Math.log(hi);
        return { f: function (v) { return Math.min(6, Math.floor(((Math.log(v) - L) / (H - L + 1e-9)) * 7)); }, lo, hi };
      }
      return { f: function (v) { return Math.min(6, Math.floor(((v - lo) / (hi - lo + 1e-9)) * 7)); }, lo, hi };
    }
    function render() {
      const ramp = [1, 2, 3, 4, 5, 6, 7].map(function (k) { return cssVar("--q" + k); });
      const b = bins();
      cells.forEach(function (c) {
        const v = mode === "reviews" ? c.cell.reviews : c.cell.agree;
        const bg = ramp[b.f(v)];
        c.n.style.background = bg;
        c.n.style.color = inkOn(bg);
        c.n.textContent = mode === "reviews" ? compact(v) : v + "%";
        c.n.setAttribute("aria-label", c.a.name + " statements reviewed by " + c.v.name + ": " + (mode === "reviews" ? fmt(v) + " reviews" : v + "% of reviews matched the final decision"));
      });
      document.getElementById("hm-title").textContent = mode === "reviews" ? "Fidelity reviews completed" : "Reviews that matched the final decision";
      document.getElementById("hm-legend").replaceChildren(
        el("span", { text: mode === "reviews" ? compact(b.lo) + " reviews" : b.lo + "%" }),
        el("span", { class: "ramp" }, ramp.map(function (c) { const i = el("i"); i.style.background = c; return i; })),
        el("span", { text: mode === "reviews" ? compact(b.hi) + " (log steps)" : b.hi + "%" }),
        el("span", { class: "xk" }, [el("i"), "same family, not allowed"])
      );
    }
    render();
    onReveal(host);
    const btns = Array.from(document.querySelectorAll("#review .seg button"));
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () { pressOne(btns, btn); mode = btn.dataset.hm; render(); });
    });
    FAH.darkLight.addEventListener("change", render);

    const total = cells.reduce(function (s, c) { return s + c.cell.reviews; }, 0);
    const tiles = document.getElementById("matrix-tiles");
    [["Fidelity reviews", fmt(total), "each agreed statement, reviewed by two families that wrote neither version"], ["Accepted on first review", "83%", "of agreed statements; the rest were reopened, rejected or sent to a human"], ["Canaries caught", "93%", "planted bugs flagged by reviewers"]].forEach(function (t) {
      const tile = el("div", { class: "tile glass reveal" }, [el("div", { class: "row" }, [el("span", { class: "tl", text: t[0] }), el("span", { class: "demo-tag", text: "demo" })]), el("div", { class: "tv", text: t[1] }), el("div", { class: "ts", text: t[2] })]);
      tiles.appendChild(tile); onReveal(tile);
    });
  }

  /* ---------------- throughput line (crosshair) ----------------
     Built once; a push only moves the path, the end dot and its label, so a hover
     in progress survives the 4-second update. Rebuilt only when the width changes. */
  const line = { data: D.throughput.slice() };
  function lineChart() {
    const host = document.getElementById("throughput");
    const m = { l: 30, r: 34, t: 10, b: 22 }, max = 80;
    let W = 0, H = 0, s, area, ln, end, endl, xh, xd, hoverI = -1, lastEvt = null;
    const n = function () { return line.data.length; };
    const x = function (i) { return m.l + (i / (n() - 1)) * (W - m.l - m.r); };
    const y = function (v) { return m.t + (1 - v / max) * (H - m.t - m.b); };
    const rows = function (i) { return [{ cls: "tv", text: line.data[i] + " proofs / min" }, { cls: "tn", text: (n() - 1 - i) === 0 ? "now" : (n() - 1 - i) + " min ago" }, { cls: "tx", text: "Demo data" }]; };

    function build() {
      W = host.clientWidth || 400; H = host.clientHeight || 200;
      s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img" });
      const g = svg("g", { class: "grid" });
      [0, 20, 40, 60, 80].forEach(function (v) {
        g.appendChild(svg("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }));
        const t = svg("text", { x: m.l - 6, y: y(v) + 4, "text-anchor": "end" }); t.textContent = v; g.appendChild(t);
      });
      s.appendChild(g);
      [["30 min ago", 0, "start"], ["now", n() - 1, "end"]].forEach(function (a) { const t = svg("text", { class: "xl", x: x(a[1]), y: H - 4, "text-anchor": a[2] }); t.textContent = a[0]; s.appendChild(t); });
      area = svg("path", { class: "area" }); ln = svg("path", { class: "ln" });
      end = svg("circle", { class: "end", r: 4.5 }); endl = svg("text", { class: "endl" });
      xh = svg("line", { class: "xh", y1: m.t, y2: H - m.b }); xd = svg("circle", { class: "xd", r: 4.5 });
      const hit = svg("rect", { x: m.l, y: 0, width: W - m.l - m.r, height: H, fill: "transparent" });
      [area, ln, end, endl, xh, xd, hit].forEach(function (k) { s.appendChild(k); });
      hit.addEventListener("pointermove", function (e) {
        const r = s.getBoundingClientRect();
        hoverI = Math.max(0, Math.min(n() - 1, Math.round(((e.clientX - r.left) - m.l) / (W - m.l - m.r) * (n() - 1))));
        lastEvt = e;
        setHover();
      });
      hit.addEventListener("pointerleave", function () { hoverI = -1; host.classList.remove("hover"); hideTip(); });
      host.replaceChildren(s);
      update();
    }
    function setHover() {
      xh.setAttribute("x1", x(hoverI)); xh.setAttribute("x2", x(hoverI));
      xd.setAttribute("cx", x(hoverI)); xd.setAttribute("cy", y(line.data[hoverI]));
      host.classList.add("hover");
      if (lastEvt) showTip(lastEvt, rows(hoverI));
    }
    function update() {
      const k = n(), last = line.data[k - 1];
      const pts = line.data.map(function (v, i) { return x(i) + "," + y(v); }).join(" L");
      area.setAttribute("d", "M" + x(0) + "," + y(0) + " L" + pts + " L" + x(k - 1) + "," + y(0) + " Z");
      ln.setAttribute("d", "M" + pts);
      end.setAttribute("cx", x(k - 1)); end.setAttribute("cy", y(last));
      endl.setAttribute("x", x(k - 1) + 8); endl.setAttribute("y", y(last) + 4); endl.textContent = last;
      s.setAttribute("aria-label", "Proofs per minute over the last 30 minutes; latest " + last);
      if (hoverI >= 0) setHover();
    }
    build();
    if ("ResizeObserver" in window) {
      let pending = 0;
      new ResizeObserver(function () {
        if (pending) return;
        pending = requestAnimationFrame(function () { pending = 0; if (Math.abs(host.clientWidth - W) >= 1) build(); });
      }).observe(host);
    }
    line.push = function (v) { line.data.push(v); line.data.shift(); update(); };
  }

  window.FAH_CHARTS = {
    init: function () { dotField(); realTiles(); domainBars(); leanCols(); annalsBars(); sizes(); heatmap(); lineChart(); },
    line,
    pressOne
  };
})();
