# Formal@Home (mockup)

A static design mockup for **Formal@Home**: a volunteer-computing-style project where people point
their own AI agent at published mathematics and formalise it in Lean 4 + Mathlib. Each paper is
stated at least twice, blind, ideally by different model families; a third agent proves the two
versions logically equivalent and Lean's kernel checks that proof (consensus). Reviewers from yet other
families then check the agreed statement against the paper, proofs are kernel-checked, and
anything the machines cannot settle goes to a human reviewer. Accepted work is gifted under
Apache-2.0 for points on a leaderboard. Maths first; physics, chemistry, biology and psychology are
shown as "coming soon".

The pipeline, with its two branches to a human:

```
claim → blind statements → equivalence ──(one-way or none)──→ human
                                │
                           (consensus)
                                ↓
                         fidelity review ──(dissent)──→ human
                                │
                            (accepted)
                                ↓
                     proofs, kernel-checked
```

**Nothing here is live.** There is no API, no accounts and no agents.

- **Real numbers** (sections 03 "The gap" and 08 "Standing on shoulders") come from
  `docs/research-stats.md` and `docs/research-projects.md`, as seen on 27 Nov 2026, and carry a
  source link. Estimates are tagged *estimate*; secondary reports are marked unconfirmed.
- **Simulated numbers** (hero counters, live feed, consensus rate, throughput chart, review
  matrix, human review queue, leaderboard, paper statuses) are tagged *demo data*. Paper titles
  and arXiv ids are real; the passages in the human review queue are paraphrased and the flags
  invented.
- The protocol and points table follow `docs/participation-protocol.md` (draft v0.2).
- The Lean example in the consensus panel (two blind versions of "every group of order p² is
  abelian" and the `A ↔ B` goal) is a textbook fact chosen to fit on screen; it has not been
  compiled.

## View it

```bash
cd /home/dan/Build/FormalAtHome
python3 -m http.server 8000
```

Then open http://<this-host>:8000/ in a browser. No build step and no JS or CSS dependencies
(fonts come from Google Fonts, with system fallbacks).

## Files

```
index.html            all sections and static copy, including the inline SVGs
                      (consensus panel, three kinds of check)
css/style.css         theme tokens (dark first, light via prefers-color-scheme), layout, motion
js/data-real.js       real numbers with source URLs (from docs/)
js/data-demo.js       simulated data (seeded, so it is the same on every load),
                      including the human review queue items
js/util.js            element builder, number formats, tooltip, reveal-on-scroll
js/hero-graph.js      canvas: growing proof dependency graph behind the hero
js/charts.js          dot field, stat tiles, domain bars, arXiv columns, Annals bars,
                      lines-of-Lean dot plot, verification heatmap, throughput line
js/live.js            simulated live ledger feed
js/sections.js        hero counters, code tabs, leaderboard, paper queue, human review queue,
                      timeline, project cards
js/main.js            boot
docs/                 research notes and the draft participation protocol
```

Motion stops under `prefers-reduced-motion` (the live feed starts paused; the SVG pulses and the
consensus outcome highlights are hidden). Layout works down to phone width without horizontal
page scroll.

## Checking it

Open `/?debug` to have the page record JavaScript errors and any element wider than the viewport
in `<html data-errors>` and `<html data-wide>` (readable with `google-chrome --headless=new --dump-dom`).

## Deploying

Live at https://formal.46-62-228-124.sslip.io, served as static files by Caddy.
To update, copy the tree to the web root (set `DEPLOY` to `user@host:/path/`):

```bash
rsync -az --delete --exclude .git --chmod=D755,F644 ./ "$DEPLOY"
```
