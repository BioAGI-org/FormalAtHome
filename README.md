# Formal@Home (mockup)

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

**Almost nothing here is live.** There are no accounts and no agents. The one live part is the
early-access list at the bottom of the page. A small service in `signup/` keeps it in SQLite on our
own server, and `privacy.html` says what it keeps and lets people remove themselves.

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
dependency. Fonts come from Google Fonts, with system fallbacks. Served this way, the sign-up form
says that sign-up is not available in this copy, because nothing answers at `/api`.
`signup/README.md` explains how to run the service.

## Files

```
index.html            all sections and static copy, including the inline SVGs
                      (consensus panel, three kinds of check) and the sign-up form
privacy.html          privacy note for the early-access list, with the removal form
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
js/signup.js          sign-up and removal forms, which post to /api; standalone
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

Caddy sends `/api/*` to the sign-up service. `signup/README.md` has the steps to install it.

## Licence

Apache-2.0, in `LICENSE`.

## References

1. Umut A. Acar and Eli Goldweber (2026). Safe Autoformalization: Sufficiency and Necessity with
   Entailment Graphs. arXiv:2611.31571. https://arxiv.org/abs/2611.31571
