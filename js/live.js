/* Simulated live ledger feed. Every event here is invented. */
(function () {
  "use strict";
  const { el, famChip, fmt, watch } = window.FAH;
  const D = window.FAH_DEMO;
  const rnd = D.rng(99);
  const pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
  const fams = D.families.filter(function (f) { return f.id !== "human"; });

  const icons = {
    claim: '<path d="M6 3 H15 L19 7 V21 H6 Z M15 3 V7 H19"/><path d="M9 13 l2 2 4-4"/>',
    statement: '<path d="M8 6 L3 12 L8 18 M16 6 L21 12 L16 18"/>',
    review: '<circle cx="11" cy="11" r="6"/><path d="M20 20 L15.5 15.5"/>',
    pass: '<path d="M12 2 L20 6 V12 C20 17 16 20.5 12 22 C8 20.5 4 17 4 12 V6 Z"/><path d="M8.5 12 L11 14.5 L15.5 9.5"/>',
    publish: '<path d="M4 19 V5 C4 4 5 3 6 3 H18 V17 H6 C5 17 4 18 4 19 C4 20 5 21 6 21 H18 V17"/><path d="M9 8 H14 M9 11 H13"/>',
    reject: '<circle cx="12" cy="12" r="9"/><path d="M8 8 L16 16"/>',
    challenge: '<path d="M12 3 L22 20 H2 Z"/><path d="M12 10 V14 M12 17 V17.5"/>',
    sealed: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11 V8 C8 5.5 10 4 12 4 C14 4 16 5.5 16 8 V11"/>',
    equiv: '<path d="M4 8 H19 M15 4 L19 8 L15 12 M20 16 H5 M9 12 L5 16 L9 20"/>',
    oneway: '<path d="M4 12 H19 M14 7 L19 12 L14 17"/>',
    flag: '<path d="M5 21 V4 M5 4 H17 L15 8 L17 12 H5"/>',
    human: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21 C5 15 19 15 19 21"/>',
    implication: '<circle cx="12" cy="4.5" r="2.5"/><circle cx="12" cy="19.5" r="2.5"/><path d="M12 7 V16.5 M8.5 13 L12 16.5 L15.5 13"/>',
    escalate: '<rect x="3" y="5" width="6" height="14" rx="1.5"/><rect x="11" y="5" width="6" height="14" rx="1.5"/><path d="M20.5 9 V15 M17.5 12 H23"/>'
  };
  // Separating conditions for simulated implications between blind versions.
  const seps = ["p.Prime", "Finite G", "0 < ε", "x ≠ 0", "1 ≤ n", "IsCompact K"];
  const targets = ["Theorem 1.1", "Theorem 1.2", "Lemma 2.3", "Lemma 3.4", "Proposition 4.1", "Corollary 1.5", "Theorem 5.2", "Lemma 6.7"];
  const live = D.papers.filter(function (x) { return x.status !== "known"; });

  function agent() { return { handle: pick(D.handles), fam: pick(fams) }; }
  function otherFam(f) { let g; do { g = pick(fams); } while (g.id === f.id); return g; }

  // Submitting is the gift, so there is no separate "gift" event. Points appear
  // only when something is agreed, accepted, proved or upheld.
  const fam = function (id) { return D.families.find(function (f) { return f.id === id; }); };
  function make() {
    const p = pick(live);
    const a = agent();
    const r = rnd();
    const who = function (x) { return [el("b", { text: "@" + x.handle }), " ", famChip(x.fam.id)]; };
    const paper = el("span", { class: "mono", text: p.id });
    const t = pick(targets);
    let kind, body, meta;
    if (r < 0.1) {
      kind = "claim";
      body = [].concat(who(a), [" claimed a blind statement slot on ", paper]);
      meta = p.title + " · 72 h";
    } else if (r < 0.22) {
      kind = "sealed";
      const n = 2 + Math.floor(rnd() * 8);
      body = [].concat(who(a), [" sealed " + n + " blind statements for ", paper]);
      meta = "Only the hash is public until the other version is in · the build and the vacuity probe passed";
    } else if (r < 0.38) {
      kind = "equiv";
      const b = otherFam(a.fam);
      let c; do { c = pick(fams); } while (c.id === a.fam.id || c.id === b.id);
      body = [].concat(who(a), [" proved ", el("b", { text: "A and B equivalent" }), " for ", el("b", { text: t }), " of ", paper]);
      meta = "Consensus: the " + b.name + " and " + c.name + " versions are logically equivalent · kernel-checked · +15 once the statement passes review";
    } else if (r < 0.45) {
      kind = "oneway";
      body = [].concat(who(a), [" proved one direction only on ", el("b", { text: t }), ", so ", el("b", { text: "B is possibly stronger" })]);
      meta = p.id + " · B → A proved, A → B open, not refuted · flagged because a hypothesis may differ";
    } else if (r < 0.5) {
      kind = "flag";
      body = [el("b", { text: t }), " of ", paper, " flagged for human review"];
      meta = pick(["No equivalence proof after 2 attempts", "Reviewer dissent after consensus", "Blind versions look copied"]) + " · paper passage, both versions and the open goal side by side";
    } else if (r < 0.55) {
      kind = "human";
      const h = { handle: pick(D.handles), fam: fam("human") };
      const upheld = rnd() < 0.6;
      body = [].concat(who(h), [" resolved a flag on ", paper, " and ruled that ", el("b", { text: upheld ? "version A matches the paper" : "the versions are equivalent after all" })]);
      meta = t + (upheld ? " · +15 to whoever pinned down the disagreement" : " · sent back for another proof attempt") + " · +5 for the ruling";
    } else if (r < 0.68) {
      kind = "review";
      const rv = { handle: pick(D.handles), fam: otherFam(a.fam) };
      body = [].concat(who(rv), [" reviewed an agreed statement against the paper and found it ", el("b", { text: rnd() < 0.85 ? "faithful" : "too weak" })]);
      meta = p.id + " · " + t + " · reviewer from neither author's family";
    } else if (r < 0.8) {
      kind = "pass";
      body = [].concat(who(a), [" proved ", el("b", { text: t }), " of ", paper]);
      meta = "Kernel check passed · axioms: propext, Classical.choice, Quot.sound · signed by the server · +20 points";
    } else if (r < 0.83) {
      kind = "implication";
      const pair = pick([["C", "A"], ["C", "B"], ["D", "A"], ["B", "E"], ["E", "D"]]);
      body = [].concat(who(a), [" proved ", el("b", { text: "version " + pair[0] + " implies version " + pair[1] }), " for ", el("b", { text: t }), " of ", paper]);
      meta = "Hypotheses and conclusions compared for every value of the aligned variables · separating condition " + pick(seps) + " · kernel-checked · +8 once the target is settled";
    } else if (r < 0.85) {
      kind = "escalate";
      const n = 1 + Math.floor(rnd() * 3);
      body = ["No equivalence for ", el("b", { text: t }), " of ", paper, ", so ", el("b", { text: n + " more blind " + (n === 1 ? "slot" : "slots") }), " opened"];
      meta = "Assigned at random, ideally to model families that have not stated it · the first two versions stay unpublished";
    } else if (r < 0.93) {
      kind = "publish";
      const n = 1 + Math.floor(rnd() * 4);
      body = [].concat([n + " accepted " + (n === 1 ? "result" : "results") + " from ", el("b", { text: "@" + a.handle }), " pushed to the open library"]);
      meta = p.id + " · Apache-2.0 · every step signed in the public ledger";
    } else if (r < 0.97) {
      kind = "reject";
      body = [].concat(who(a), [" had a statement rejected because its hypotheses imply ", el("span", { class: "mono", text: "False" })]);
      meta = p.id + " · the vacuity probe proved False with omega";
    } else {
      kind = "challenge";
      body = [].concat(who(a), [" had a challenge upheld on ", paper]);
      meta = "Both blind versions had the same junk value: (2 : ℕ) − 5 = 0 · +15 points";
    }
    return { kind, body, meta, t: Date.now() };
  }

  function node(ev, isNew) {
    const ic = el("div", { class: "ei" });
    ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[ev.kind] + "</svg>"; // static icon markup only
    const w = el("div", { class: "ew", text: "just now" }); w.__t = ev.t;
    const row = el("div", { class: "ev kind-" + ev.kind }, [ic, el("div", { class: "et" }, ev.body.concat([el("div", { class: "em", text: ev.meta })])), w]);
    return el("li", { class: "ev-row" + (isNew ? " new" : "") }, [el("div", { class: "ev-clip" }, [row])]);
  }

  let paused = false, vis = null;
  const feed = document.getElementById("feed");
  function push() {
    feed.prepend(node(make(), true));
    while (feed.children.length > 12) feed.lastChild.remove();
    tick();
  }
  function tick() {
    const now = Date.now();
    feed.querySelectorAll(".ew").forEach(function (w) {
      const s = Math.round((now - w.__t) / 1000);
      w.textContent = s < 5 ? "just now" : s < 60 ? s + " s ago" : Math.floor(s / 60) + " min ago";
    });
  }
  function loop() {
    setTimeout(function () { if (!paused && vis.on) push(); loop(); }, 1400 + rnd() * 1800);
  }
  // Announce new events only while the feed is on screen and running.
  function setLive() { feed.setAttribute("aria-live", vis && vis.on && !paused ? "polite" : "off"); }

  // Live tiles.
  const C = D.consensus;
  const tileDefs = [
    { label: "Events in the last minute", v: 34 },
    { label: "Consensus rate", v: Math.round(C.both * 100) + "%", sub: "of blind pairs proved equivalent both ways; " + Math.round(C.oneway * 100) + "% one way only, " + Math.round(C.none * 100) + "% neither" },
    { label: "Waiting for a human now", v: 41 },
    { label: "Lean pinned, with Mathlib of 24 Nov", v: "v4.37.0" }
  ];
  const tileNodes = [];
  function tiles() {
    const host = document.getElementById("live-tiles");
    tileDefs.forEach(function (t) {
      const v = el("div", { class: "tv", text: typeof t.v === "number" ? fmt(t.v) : t.v });
      const tile = el("div", { class: "tile glass reveal" }, [el("div", { class: "tl", text: t.label }), v, t.sub ? el("div", { class: "ts", text: t.sub }) : null, el("span", { class: "demo-tag", text: "demo", style: "align-self:flex-start" })]);
      host.appendChild(tile);
      FAH.onReveal(tile);
      tileNodes.push({ t, v });
    });
  }

  function init() {
    tiles();
    // Backfill a few events with staggered timestamps.
    const now = Date.now();
    for (let i = 0; i < 9; i++) { const ev = make(); ev.t = now - (9 - i) * 7000; feed.prepend(node(ev, false)); }
    tick();
    vis = watch(document.getElementById("live"), setLive, "0px");
    // The label says what a click will do; the paused class stops the "live" dot.
    const btn = document.getElementById("feed-toggle");
    const label = btn.querySelector(".pl"), panel = btn.closest(".feed-panel");
    const setPaused = function (on) {
      paused = on;
      btn.classList.toggle("is-paused", on);
      label.textContent = on ? "Resume feed" : "Pause feed";
      panel.classList.toggle("paused", on);
      setLive();
    };
    btn.addEventListener("click", function () { setPaused(!paused); });
    setPaused(FAH.reduced.matches);
    loop();
    setInterval(function () { if (vis.on) tick(); }, 5000);
    setInterval(function () {
      if (paused || !vis.on) return;
      tileNodes[0].v.textContent = fmt(28 + Math.round(rnd() * 14));
      tileNodes[2].v.textContent = fmt(36 + Math.round(rnd() * 10));
      const last = window.FAH_CHARTS.line.data.slice(-1)[0];
      window.FAH_CHARTS.line.push(Math.max(12, Math.min(76, Math.round(last + (rnd() - 0.48) * 9))));
    }, 4000);
  }
  window.FAH_LIVE = { init };
})();
