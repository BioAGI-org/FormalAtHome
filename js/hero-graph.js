/* Hero background: a proof dependency graph that grows, checks and fades.
   New lemmas appear and link to earlier ones; pulses run along the edges as
   the "kernel" checks them; checked nodes glow. Static under reduced motion. */
(function () {
  "use strict";
  const canvas = document.getElementById("hero-graph");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const rnd = window.FAH_DEMO.rng(7);
  const names = ["lemma_3_4", "thm_1_2", "cor_2_1", "prop_4_7", "lemma_A_2", "thm_5_1", "aux_bound", "key_ineq", "main", "def_good", "claim_6", "lemma_2_9"];

  let W = 0, H = 0, dpr = 1, nodes = [], pulses = [], last = 0, spawnAcc = 0, running = false, visible = true;
  let colA, colB, colText, colEdge;
  let blocks = [];   // text boxes in the hero, in canvas coordinates, padded

  // Measure the actual text lines (not the full-width block boxes) and the counters,
  // so the graph can fade out behind them and never put a label on top of text.
  function measure() {
    const c = canvas.getBoundingClientRect(), pad = 14;
    blocks = [];
    const add = function (r) { if (r.width && r.height) blocks.push({ l: r.left - c.left - pad, t: r.top - c.top - pad, r: r.right - c.left + pad, b: r.bottom - c.top + pad }); };
    document.querySelectorAll(".hero-inner h1, .hero-inner .pitch, .hero-inner .eyebrow, .hero-inner .hero-note").forEach(function (n) {
      const range = document.createRange(); range.selectNodeContents(n);
      Array.from(range.getClientRects()).forEach(add);
    });
    document.querySelectorAll(".hero-inner .cta-row > *, .hero-inner .counter").forEach(function (n) { add(n.getBoundingClientRect()); });
  }
  // Distance from (x, y) to the nearest text box; 0 inside one.
  function textDist(x, y) {
    let d = Infinity;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const dx = Math.max(b.l - x, 0, x - b.r), dy = Math.max(b.t - y, 0, y - b.b);
      d = Math.min(d, Math.hypot(dx, dy));
      if (!d) return 0;
    }
    return d;
  }

  function readColors() {
    colA = FAH.cssVar("--acc-a") || "#8b7bff";
    colB = FAH.cssVar("--acc-b") || "#38d0e6";
    colText = FAH.cssVar("--muted") || "#8a90a2";
    colEdge = FAH.cssVar("--axis") || "#363d52";
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const maxNodes = function () { return Math.round(Math.min(150, Math.max(50, (W * H) / 9000))); };

  function spawn(now) {
    // Favour the right side at every width so the title stays readable.
    const bias = W > 900 ? 0.3 : 0.45;
    const x = (bias + rnd() * (1 - bias)) * W;
    const y = 40 + rnd() * (H - 80);
    const n = { x, y, vx: (rnd() - 0.5) * 0.06, vy: (rnd() - 0.5) * 0.06, born: now, checked: 0, r: 2 + rnd() * 2.5,
      parents: [], label: rnd() < 0.12 ? names[Math.floor(rnd() * names.length)] : null, dying: 0, dead: false };
    const near = nodes.filter(function (m) { return !m.dying; })
      .map(function (m) { return { m, d: Math.hypot(m.x - x, m.y - y) }; })
      .filter(function (o) { return o.d < 220; })
      .sort(function (a, b) { return a.d - b.d; })
      .slice(0, 1 + Math.floor(rnd() * 3));
    near.forEach(function (o) {
      n.parents.push(o.m);
      pulses.push({ from: n, to: o.m, t: 0, speed: 0.0009 + rnd() * 0.0008, delay: 300 + rnd() * 900 });
    });
    if (!near.length) n.checked = now + 400;
    nodes.push(n);
    const alive = nodes.filter(function (m) { return !m.dying; });
    if (alive.length > maxNodes()) alive[0].dying = now;
  }

  function seed() {
    nodes = []; pulses = [];
    const now = performance.now();
    const k = maxNodes();
    for (let i = 0; i < k; i++) spawn(now - 4000);
    nodes.forEach(function (n) { n.born = now - 4000; n.checked = now - 2000; });
    pulses = [];
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    // edges
    ctx.lineWidth = 1;
    nodes.forEach(function (n) {
      const a = alpha(n, now);
      n.parents.forEach(function (p) {
        const pa = Math.min(a, alpha(p, now));
        if (pa <= 0) return;
        ctx.globalAlpha = pa * (n.checked && now > n.checked ? 0.55 : 0.28);
        ctx.strokeStyle = n.checked && now > n.checked ? colA : colEdge;
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      });
    });
    // pulses
    pulses.forEach(function (p) {
      if (p.t <= 0 || p.t >= 1) return;
      const x = p.from.x + (p.to.x - p.from.x) * p.t, y = p.from.y + (p.to.y - p.from.y) * p.t;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = colB;
      ctx.shadowColor = colB; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    });
    // nodes
    nodes.forEach(function (n) {
      const a = alpha(n, now);
      if (a <= 0) return;
      const ok = n.checked && now > n.checked;
      const glow = ok ? Math.max(0, 1 - (now - n.checked) / 1400) : 0;
      ctx.globalAlpha = a;
      if (glow > 0) {
        ctx.globalAlpha = a * glow * 0.6;
        ctx.fillStyle = colB;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 10 * glow + 4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a;
      }
      ctx.fillStyle = ok ? colB : colA;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      // No label where it would sit on, or run into, text.
      if (n.label && a > 0.3 && textDist(n.x, n.y) > 0 && textDist(n.x + 8 + n.label.length * 7, n.y) > 0) {
        ctx.globalAlpha = a * 0.7;
        ctx.fillStyle = colText;
        ctx.font = "11px 'JetBrains Mono', monospace";
        ctx.fillText((ok ? "✓ " : "") + n.label, n.x + 8, n.y + 4);
      }
    });
    ctx.globalAlpha = 1;
  }

  // Fade the graph behind the text so it stays readable: about 0.15 inside a text box,
  // rising smoothly to full strength 60px away from it.
  function zone(n) {
    const t = Math.min(1, textDist(n.x, n.y) / 60);
    return 0.15 + 0.85 * t * t * (3 - 2 * t);
  }
  function alpha(n, now) {
    let a = Math.min(1, (now - n.born) / 700) * zone(n);
    if (n.dying) a *= Math.max(0, 1 - (now - n.dying) / 1500);
    return a;
  }

  function step(now) {
    if (!running) return;
    const dt = Math.min(64, now - (last || now)); last = now;
    spawnAcc += dt;
    if (spawnAcc > 420) { spawnAcc = 0; spawn(now); }
    nodes.forEach(function (n) {
      n.x += n.vx * dt; n.y += n.vy * dt;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
    });
    pulses.forEach(function (p) {
      if (p.delay > 0) { p.delay -= dt; return; }
      p.t += p.speed * dt;
      if (p.t >= 1 && !p.done) {
        p.done = true;
        const pending = pulses.some(function (q) { return q.from === p.from && !q.done; });
        if (!pending) p.from.checked = now;
      }
    });
    pulses = pulses.filter(function (p) { return !p.done; });
    let removed = false;
    nodes = nodes.filter(function (n) { const gone = n.dying && now - n.dying > 1500; if (gone) { n.dead = true; removed = true; } return !gone; });
    if (removed) nodes.forEach(function (n) { n.parents = n.parents.filter(function (p) { return !p.dead; }); });
    draw(now);
    requestAnimationFrame(step);
  }

  function start() {
    if (running || FAH.reduced.matches || !visible || document.hidden) return;
    running = true; last = 0; requestAnimationFrame(step);
  }
  function stop() { running = false; }

  function init() {
    readColors(); resize(); measure(); seed(); draw(performance.now());
    start();
    // Canvas size follows the hero (fonts loading can change its height), not just the window.
    if ("ResizeObserver" in window) new ResizeObserver(function () { resize(); measure(); if (!running) draw(performance.now()); }).observe(canvas);
    else window.addEventListener("resize", function () { resize(); measure(); if (!running) draw(performance.now()); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); if (!running) draw(performance.now()); });
    setTimeout(function () { measure(); if (!running) draw(performance.now()); }, 1200);   // after the reveal transition settles
  }

  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", function () { readColors(); if (!running) draw(performance.now()); });
  FAH.reduced.addEventListener("change", function () { FAH.reduced.matches ? stop() : start(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? start() : stop(); }).observe(canvas);
  }
  window.FAH_HERO = { init };
})();
