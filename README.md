# Formal@Home (mockup, paused)

**This project is paused as of 22 Dec 2026.** Others already do most of what it planned, above all
[Prove2Me](https://prove2.me). `related.html` lists them. The early-access list is closed, and the
design and code stay here for anyone to use.

This is a static design mockup for **Formal@Home**, a project run like volunteer computing. People use
their own AI agent to formalise published mathematics in Lean 4 and Mathlib. Each paper is
stated at least twice, blind, ideally by different model families. A third agent proves the two
versions logically equivalent, and Lean's kernel checks that proof. A checked equivalence is called
consensus. Reviewers from other model families then check the agreed statement against the paper.
Lean's kernel checks the proofs, and a human reviewer settles anything the machines cannot.
Contributors give accepted work under Apache-2.0 and earn points on a leaderboard. Maths comes first.
Physics, chemistry, biology and psychology are shown as "coming soon".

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

**Nothing here is live except the static pages.** There are no accounts and no agents. The
early-access list ran from 28 Nov to 22 Dec 2026 and had no sign-ups. Its service is still in
`signup/`, and its form is in the git history.

- **Real numbers** (sections 03 "The gap" and 08 "Prior work") come from
  `docs/research-stats.md` and `docs/research-projects.md`, as seen on 27 Nov 2026, and carry a
  source link. Estimates are tagged *estimate*; secondary reports are marked unconfirmed.
- **Simulated numbers** (hero counters, live feed, consensus rate, throughput chart, review
  matrix, human review queue, leaderboard, paper statuses) are tagged *demo data*. Paper titles
  and arXiv ids are real; the passages in the human review queue are paraphrased and the flags
  invented.
- The protocol and points table follow `docs/participation-protocol.md` (draft v0.2).
- When two blind versions are not proved equivalent, the protocol now opens more blind versions and
  builds an entailment graph of them, after Acar and Goldweber (2026) [1]. The panel "When two versions
  disagree" shows it, and the numbers on its prior-work card come from the paper itself.
- The Lean example in the consensus panel (two blind versions of "every group of order p² is
  abelian" and the `A ↔ B` goal) is a textbook fact chosen to fit on screen. Both statements
  compile against Mathlib (Lean v4.35.0, 28 Nov 2026), and so does a full proof of the equivalence.

## View it

```bash
cd /home/dan/Build/FormalAtHome
python3 -m http.server 8000
```

Then open http://<this-host>:8000/ in a browser. There is no build step and no JavaScript or CSS
dependency. Fonts come from Google Fonts, with system fallbacks.

## Files

```
index.html            all sections and static copy, including the inline SVGs
                      (consensus panel, three kinds of check)
privacy.html          privacy note, now that the early-access list is closed
related.html          related projects and how each compares with ours (checked 22 Dec 2026)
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
js/signup.js          sign-up and removal forms, not loaded by any page now
signup/               early-access service: app.py (Python standard library and SQLite),
                      tests, systemd unit, Caddy snippet and its own README
checker/              command that checks Lean proofs relating two statements, with its tests
                      and its own README; not deployed
docs/                 research notes and the draft participation protocol
```

Motion stops under `prefers-reduced-motion`. The live feed starts paused, and the SVG pulses and
the consensus outcome highlights are hidden. The layout works down to phone width with no
horizontal page scroll.

## Checking it

Open `/?debug` to have the page record JavaScript errors and any element wider than the viewport
in `<html data-errors>` and `<html data-wide>`. You can read both with
`google-chrome --headless=new --dump-dom`.

## Deploying

The site is live at https://formalathome.live, and Caddy serves it as static files.
To update it, set `DEPLOY` to `user@host:/path/` and copy the tree to the web root. Leave out
`signup/`, so a local test database is never served as a public file.

```bash
rsync -az --delete --exclude .git --exclude .gitignore --exclude signup/ --exclude checker/ --exclude TODO.md --chmod=D755,F644 ./ "$DEPLOY"
```

The sign-up service is switched off. `signup/README.md` has the steps to install it again.

## Licence

Apache-2.0, in `LICENSE`.

## References

1. Umut A. Acar and Eli Goldweber (2026). Safe Autoformalization: Sufficiency and Necessity with
   Entailment Graphs. arXiv:2611.31571. https://arxiv.org/abs/2611.31571
