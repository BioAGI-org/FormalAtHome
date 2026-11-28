# Large-scale maths formalisation efforts (as of 2026-11-27)

Every number below was seen on 2026-11-27 at the URL given next to it. "Secondary" means a news or aggregator report, not the project's own page. "Unconfirmed" means I could not check the number against a primary source.

## The big picture

- **2024–2025:** big projects were mostly led by humans (Equational Theories, PFR, Carleson, FLT at Imperial), with AI as a helper.
- **2025–2026:** AI agents now produce very large formal proofs largely on their own: strong PNT (Math Inc, 2025), sphere packing in dimensions 8 and 24 (Math Inc, early 2026), Fermat's Last Theorem (Anthropic, Sep 2026), the Classification of Finite Simple Groups (Axiom, Oct 2026).
- **The main open question:** do these proofs state what the paper actually claims? A proof can compile in Lean and still prove a slightly different statement. Tao, Buzzard, Meta and the Navier–Stokes critique paper all raise this.

---

## Terence Tao's projects

### Equational Theories Project
- **Lead:** Terence Tao (UCLA), with a large community. Paper has 34 authors.
- **What:** Settle every implication between the 4,694 simplest equational laws for magmas (a set with one binary operation).
- **Status:** Done (the main goal). The repo page still marks the paper as work in progress.
- **Numbers:**
  - 4,694 laws; 22,028,942 implications settled. Sources: https://github.com/teorth/equational_theories and https://arxiv.org/abs/2512.07087 (seen 2026-11-27)
  - Launched 25 Sep 2024. Source: repo page (seen 2026-11-27)
  - Main goal reached 14 Apr 2025. Source: search summary of the arXiv HTML v2 (https://arxiv.org/html/2512.07087v2). Not shown on the abstract page I fetched.
  - Paper: arXiv 2512.07087, v1 8 Dec 2025, v2 16 Dec 2025, 34 authors. Source: https://arxiv.org/abs/2512.07087 (seen 2026-11-27)
  - Repo: 1,801 commits, 571 stars. Source: https://github.com/teorth/equational_theories (seen 2026-11-27)
- **Primary URL:** https://github.com/teorth/equational_theories

### Polynomial Freiman–Ruzsa (PFR) formalisation
- **Lead:** Terence Tao, with community contributors.
- **What:** Lean 4 proof of Marton's conjecture, including the entropy inequalities it needs.
- **Status:** Done (main proof, plus a second stage taking the exponent from 12 to 11). Still active on extensions: other torsion groups, and lowering the exponent to 9.
- **Numbers:** 1,844 commits, 245 stars. Source: https://github.com/teorth/pfr (seen 2026-11-27). Completion date not shown on the repo page; not confirmed this session.
- **Primary URL:** https://github.com/teorth/pfr

### Analysis I Lean companion
- **Lead:** Terence Tao.
- **What:** A faithful Lean version of his textbook *Analysis I*, with exercises left as `sorry`. The repo also holds unrelated extras: measure theory (work in progress), physical units, finite probability, and some Erdős problem solutions.
- **Status:** Active.
- **Numbers:**
  - Announced 31 May 2025 (blog post linked from the repo). Source: https://github.com/teorth/analysis (seen 2026-11-27)
  - 1,987 commits, 2.0k stars. Same source.
- **Primary URL:** https://github.com/teorth/analysis (site: https://teorth.github.io/analysis/)

### Erdős problems community database
- **Lead:** Terence Tao's repo, tracking the problems on erdosproblems.com (that site is run by Thomas Bloom).
- **What:** A community database of status, literature and formalisation for each Erdős problem.
- **Status:** Active.
- **Numbers** (source: https://github.com/teorth/erdosproblems/blob/main/STATISTICS.md, seen 2026-11-27):
  - 1,221 problems in total
  - 570 fully open
  - 339 proved, 144 disproved, 104 otherwise solved
  - 1,024 statements formalised in Lean (held in DeepMind's formal-conjectures repo)
  - 323 solutions formalised in Lean
  - Stats moved off the README on 6 Oct 2026; the wiki of AI contributions stopped updating on 30 Jun 2026. Source: repo README (seen 2026-11-27)
  - Repo: 4,262 commits, 889 stars. Source: https://github.com/teorth/erdosproblems (seen 2026-11-27)
- **Primary URL:** https://github.com/teorth/erdosproblems

### Integrated Explicit Analytic Number Theory network (successor to PNT+)
- **Lead:** Alex Kontorovich and Terence Tao.
- **What:** The PrimeNumberTheoremAnd ("PNT+") repo aims at PNT with the classical error term, PNT in arithmetic progressions, and, as a stretch goal, Chebotarev. It now hosts the explicit number theory network, which is moving to teorth/IEANTN.
- **Status:** Active.
- **Numbers:** 3,527 commits, 357 stars. Source: https://github.com/AlexKontorovich/PrimeNumberTheoremAnd (seen 2026-11-27)
- **Primary URL:** https://github.com/AlexKontorovich/PrimeNumberTheoremAnd

---

## Google DeepMind

### formal-conjectures
- **Lead:** Google DeepMind (paper authors include Moritz Firsching, Paul Lezeau, Salvatore Mercuri, Miklós Horváth, Yaël Dillies; 11 authors in total), plus open community contributions.
- **What:** Open conjectures and solved problems stated in Lean 4 on top of Mathlib. Used as a benchmark for AI proof discovery.
- **Status:** Active.
- **Numbers:**
  - 7,559 statements: 1,642 open conjectures, 2,923 solved problems, 2,994 supporting statements. Source: https://arxiv.org/abs/2605.13171 (v2, 11 Nov 2026; accepted at the NeurIPS 2026 Datasets and Benchmarks track; seen 2026-11-27)
  - Repo: 3,276 commits, 1.4k stars, about 1k pull requests. Source: https://github.com/google-deepmind/formal-conjectures (seen 2026-11-27)
- **Primary URL:** https://github.com/google-deepmind/formal-conjectures

### AlphaProof
- **Lead:** Google DeepMind (Nature paper: Thomas Hubert, Rishi Mehta, Laurent Sartran and others).
- **What:** Reinforcement learning that searches for proofs inside Lean.
- **Status:** Done as a published system. Access goes through partner programmes; I found no open release of the model.
- **Numbers:**
  - IMO 2024: four of six problems solved together with AlphaGeometry, which is silver-medal standard. Source: https://deepmind.google/blog/ai-solves-imo-problems-at-silver-medal-level/ (seen 2026-11-27)
  - Nature paper published 12 Nov 2025, DOI 10.1038/s41586-025-09833-y. Source: search summary of the Nature and DeepMind pages (seen 2026-11-27)
- **Primary URL:** https://deepmind.google/blog/ai-solves-imo-problems-at-silver-medal-level/

### AlphaProof Nexus (May 2026)
- **Lead:** Google DeepMind (George Tsoukalas, Anton Kovsharov, Sergey Shirobokov, Pushmeet Kohli, Swarat Chaudhuri and others; 21 authors).
- **What:** Agents built on language models that search for formal proofs in Lean on research problems.
- **Status:** Done (paper out).
- **Numbers:** solved 9 of 353 open Erdős problems, at a few hundred dollars per problem; proved 44 of 492 OEIS conjectures. Paper v1 21 May 2026, v2 8 Jun 2026. Source: https://arxiv.org/abs/2605.22763 (seen 2026-11-27)
- **Primary URL:** https://arxiv.org/abs/2605.22763

### AlphaProof Code (Nov 2026)
- **Lead:** Google DeepMind.
- **What:** AI agents that formally verify software in Lean. First target: security properties of Signal's cryptographic library.
- **Status:** Announced 10 Nov 2026.
- **Numbers:** took four weeks; "over six million" lines of Lean (6.5 million in another report). Secondary sources, summarising https://deepmind.google/blog/introducing-alphaproof-code/ (I did not fetch the blog itself; seen 2026-11-27). Unconfirmed against the primary source.
- **Primary URL:** https://deepmind.google/blog/introducing-alphaproof-code/

### AlphaGeometry / AlphaGeometry2
- **Lead:** Google DeepMind.
- **What:** Olympiad geometry solver. It uses its own symbolic engine and is not Lean-based.
- **Status:** AlphaGeometry2 was published in 2025. I found no newer version in 2026.
- **Numbers:** solves 84% of IMO geometry problems from 2000 to 2024 (the first version solved 54%). Source: https://arxiv.org/abs/2502.03544 (seen 2026-11-27)
- **Primary URL:** https://github.com/google-deepmind/alphageometry2

### Gemini Deep Think, Aletheia, AI for Math Initiative (context; not formal proofs)
- **Gemini Deep Think:** gold-medal standard at IMO 2025, 35 of 42 points, in natural language rather than Lean. Source: https://deepmind.google/blog/advanced-version-of-gemini-with-deep-think-officially-achieves-gold-medal-standard-at-the-international-mathematical-olympiad/ (seen 2026-11-27)
- **Aletheia (Feb 2026):** a research agent working in natural language. Of 13 Erdős problems marked open, it solved 5 on its own; the other 8 turned out to be already solved in the literature. Source: search summary of https://arxiv.org/abs/2601.22401 (seen 2026-11-27). Not fetched directly.
- **AI for Math Initiative:** announced 29 Oct 2025, with five partners (Imperial, IAS, IHES, Simons Institute, TIFR). Partners get access to Deep Think, AlphaEvolve and AlphaProof. Source: https://blog.google/innovation-and-ai/models-and-research/google-deepmind/ai-for-math/ (seen 2026-11-27)

---

## Fermat's Last Theorem

### Imperial College FLT project (human-led)
- **Lead:** Kevin Buzzard (Imperial College London). Proof route planned mainly by Richard Taylor with Buzzard.
- **What:** Formalise a modern Wiles/Taylor–Wiles style proof of FLT in Lean.
- **Status:** Active. Funded by EPSRC grant EP/Y022904/1 until Sep 2029.
- **Numbers:** 1,716 commits, 1.1k stars. Source: https://github.com/ImperialCollegeLondon/FLT (seen 2026-11-27)
- **Primary URL:** https://github.com/ImperialCollegeLondon/FLT

### Anthropic's Claude formalisation of FLT (AI-led)
- **Lead:** Anthropic (Tianyi Peng directing dozens of Claude agents through the Prove2Me platform). Reviewed by Kevin Buzzard.
- **What:** The first complete Lean proof of FLT. It follows the Darmon–Diamond–Taylor version of Wiles's proof and reuses parts of the Imperial FLT project and flt-regular.
- **Status:** Done. Announced 4 Sep 2026; the proof first checked on 18 Aug 2026. The repo is a frozen research artefact.
- **Numbers:**
  - About 13 million lines of Lean (over 5 times Mathlib), in 11 days, using about 6 billion output tokens. Source: https://www.anthropic.com/research/formalizing-fermats-last-theorem (seen 2026-11-27)
  - The blog says 30,300 intermediate theorems, 29,500 of them used. The README says 29,511 theorems. An independent checker (the nanoda kernel) checked 1,052,234 declarations. Uses only Lean's 3 standard axioms. Source: https://github.com/anthropics/fermats-last-theorem (seen 2026-11-27)
  - Repo: 1.3k stars. Same source.
- **Caveat:** Buzzard says none of the 13 million lines can enter Mathlib as they stand. Source: secondary, https://thenextweb.com/news/anthropic-claude-fermat-last-theorem-lean-buzzard (seen 2026-11-27)
- **Primary URL:** https://github.com/anthropics/fermats-last-theorem

---

## Mathlib

- **Lead:** Lean community (Mathlib Initiative, Lean FRO).
- **What:** The main Lean 4 maths library.
- **Status:** Active.
- **Numbers:**
  - 142,199 definitions; 296,856 theorems; 772 contributors. Source: https://mathlib.org/mathlib_stats.html (seen 2026-11-27; the page shows no date)
  - About 2.5 million lines. Source: Tao's blog, 9 Oct 2026, https://terrytao.wordpress.com/2026/10/09/what-mathematicians-should-know-about-the-lean-theorem-proverquestions-of-reliability-and-ai/ (seen 2026-11-27). The stats page gave no line count.
- **Primary URL:** https://mathlib.org/mathlib_stats.html

### Tau Ceti
- **Lead:** Lean FRO and Mathlib Initiative (write-up by Kim Morrison).
- **What:** An AI-generated Lean library aiming at "all of basic mathematics". Humans write the roadmaps, and AI reviewers check that the statements match them. It sits downstream of Mathlib.
- **Status:** Active. Recent results include Burnside's p^a q^b theorem, Carathéodory boundary extension, and Schur–Weyl duality. No size figures given.
- **Primary URL:** https://lean-lang.org/use-cases/tau-ceti (seen 2026-11-27)

---

## Analysis and number theory

### Carleson's theorem
- **Lead:** Floris van Doorn (Bonn). Blueprint by Lars Becker, Asgar Jamneshan, Rajula Srivastava and Christoph Thiele.
- **What:** Lean proof of a generalised Carleson theorem, which gives pointwise convergence of Fourier series.
- **Status:** Done. Both `classical_carleson` and `metric_carleson` were finished with no `sorry`, announced 18 Jul 2025, less than 13 months after launch.
- **Numbers:** 12 major and 14 additional contributors named. Source: https://leanprover-community.github.io/archive/stream/442935-Carleson/topic/Project.20Finish.html (seen 2026-11-27). No line count given.
- **Primary URL:** https://github.com/fpvandoorn/carleson

### Strong Prime Number Theorem (Math Inc, Gauss)
- **Lead:** Math, Inc. Most of the proof was written by their Gauss agent, with humans scaffolding and reviewing.
- **What:** Strong PNT plus the complex-analysis groundwork it needs. This met a challenge Tao and Kontorovich set in Jan 2024.
- **Status:** Done (Sep 2025, per Tao's blog).
- **Numbers:**
  - About 25,000 lines; about 1,100 theorems and definitions. Source: https://math-inc.github.io/strongpnt (seen 2026-11-27)
  - Took 3 weeks. Source: search summary of the Math Inc announcement (unconfirmed)
  - A Zulip thread notes gaps where lemmas were stated wrongly. Source: https://leanprover-community.github.io/archive/stream/219941-Machine-Learning-for-Theorem-Proving/topic/Math.2C.20Inc.2C.20and.20Gauss.20discussion.html (from the search summary)
- **Primary URL:** https://math-inc.github.io/strongpnt

### Ternary Goldbach (Helfgott's proof)
- **Lead:** repo calr3/ternary-goldbach. A secondary source names Charlie Reams, working with Claude Code. H. A. Helfgott contributed the RSBounds work "with Claude".
- **What:** Lean proof that every odd number above 5 is a sum of three primes. It is conditional on two numerical inputs: Platt's check of GRH, and binary Goldbach up to 4·10^18.
- **Status:** Done but conditional. Full build passed 16 Nov 2026. The README says the version on `main` has not yet passed the standard statement checker (Comparator).
- **Numbers:**
  - 438 commits. Source: https://github.com/calr3/ternary-goldbach (seen 2026-11-27)
  - 194,000 lines; 11 discrepancies with Helfgott's text. Source: secondary, https://eu.36kr.com/zh/p/4067629942707072 (unconfirmed)
- **Primary URL:** https://github.com/calr3/ternary-goldbach

### Zeta zeros on the critical line (Anthropic)
- **What:** An unreleased Claude model raised the proven share of zeta zeros on the critical line from 41.6% to 67.2%, with a Lean formalisation (Eric Easley with Claude) that passes Comparator.
- **Status:** Done. Published 10 Aug 2026. No line count given.
- **Source:** https://www.anthropic.com/research/riemann-zeta (seen 2026-11-27). Repo: https://github.com/anthropics/zeta-23-lean

---

## Geometry, topology and analysis of PDEs

### Sphere packing in dimensions 8 and 24
- **Lead:** Maryna Viazovska and Sidharth Hariharan (EPFL) started it in Mar 2024. Math, Inc.'s Gauss completed it.
- **What:** Lean proof that the E8 lattice (dimension 8) and the Leech lattice (dimension 24) give the densest packings, plus uniqueness among periodic packings in dimension 24.
- **Status:** Done. Dimension 8 finished around Feb 2026 and dimension 24 about a week later, around Mar 2026. Dates from Tao's blog and secondary reports.
- **Numbers:**
  - Gauss took 5 days for dimension 8 and about 2 weeks for dimension 24.
  - Peak of about 500,000 lines, cut to about 180,000 after cleanup.
  - Found two errors in the sources.
  - 1,039 commits.
  - Source: https://github.com/math-inc/Sphere-Packing-Lean (seen 2026-11-27)
- **Paper:** https://arxiv.org/abs/2604.23468
- **Primary URL:** https://github.com/math-inc/Sphere-Packing-Lean

### Poincaré conjecture (AI-assisted)
- **Lead:** Zhiyuan Zhang, Axel Delaval, …, Bin Dong (9 authors).
- **What:** Lean 4 formalisation of the Poincaré conjecture, built by agents working from a blueprint written by mathematicians.
- **Status:** Preprint, 6 Oct 2026. No line count or timing given.
- **Source:** https://arxiv.org/abs/2610.08329 (seen 2026-11-27). Code: https://github.com/frenzymath/PoincareConjecture

### Navier–Stokes blowup with forcing (OpenAI)
- **Lead:** OpenAI.
- **What:** Claims that a smooth fluid with a smooth applied force can blow up in finite time, with a Lean formalisation.
- **Status:** Announced 8 Sep 2026. The forcing makes it disputed whether this meets the Clay prize formulation. OpenAI says it will not claim the prize.
- **Numbers:** the Lean work took 17 hours. No line count given. Source: https://openai.com/index/navier-stokes-solution/ (seen 2026-11-27)
- **Critique:** https://arxiv.org/abs/2610.08144 argues the Lean statement does not match the written proof (one lemma needs 5 extra derivatives in Lean, where the paper uses 4).
- **Repo:** https://github.com/openai/NavierStokesAndEuler

---

## Other 2025–2026 autoformalisation efforts

### Harmonic, Aristotle
- **What:** A Lean prover with Monte Carlo graph search, an informal lemma generator, and a geometry solver.
- **Numbers:**
  - Formal solutions to 5 of 6 IMO 2025 problems. Source: https://arxiv.org/abs/2510.01346 (seen 2026-11-27)
  - Produced the Lean proof for Erdős #728 (with GPT-5.2 Pro doing the strategy), Jan 2026. Source: https://arxiv.org/abs/2601.07421 (seen 2026-11-27)
- **2026 direction:** formal verification of software and hardware (C and Verilog, 27 Oct 2026; Rust, 16 Nov 2026), and a $300,000 donation to Lean FRO (11 Feb 2026). Source: https://harmonic.fun/news (seen 2026-11-27)
- **Primary URL:** https://harmonic.fun

### Axiom Math, Classification of Finite Simple Groups (CFSG)
- **What:** Claimed complete Lean proof of CFSG, built on Mathlib and Tau Ceti, mainly following the first-generation proof.
- **Status:** Announced 26–27 Oct 2026. Not yet independently re-checked, per a secondary report.
- **Numbers:**
  - The repo shows the proof is free of `sorry`, uses the 3 standard axioms and no `native_decide`, and has 178 stars. Source: https://github.com/AxiomMath/CFSG (seen 2026-11-27)
  - 43.1 million lines; 2.05 million declarations; 24 days; about 1.2 million lines reused from Qiuzhen-CFSG. Source: secondary, https://unite.ai/axiom-math-releases-43-1m-line-lean-proof-of-group-classification (unconfirmed)
  - 96 errors found in 47 published papers. Source: Quanta, https://www.quantamagazine.org/update/169537/ (seen 2026-11-27)
- **Primary URL:** https://github.com/AxiomMath/CFSG

### Meta, ATLAS (AutoformBot)
- **What:** Lean libraries generated by AI from 26 open-access textbooks, since extended to mathematics, computer science, physics and other applied fields.
- **Status:** Released May 2026; v2 is now live.
- **Numbers:**
  - Over 45,000 declarations. Source: search excerpt of https://arxiv.org/abs/2605.29955
  - 46,203 declarations, 42,837 proved; about 71.3% of 4,007 target theorems formalised. Source: secondary, 36kr (unconfirmed)
  - Repo: 31,304 commits, 347 stars. Source: https://github.com/facebookresearch/atlas-lean (seen 2026-11-27)
- **Primary URL:** https://github.com/facebookresearch/atlas-lean

### Mentioned but not confirmed
- **Mathematics Autoformalization Project (MAP), Jared Lichtman, launched 8 Sep 2026.** It aims to formalise all known mathematics. Only source: Tao's blog of 9 Oct 2026. No project page found.
- **Generalised Riemann hypothesis claim (Levent Alpöge with Claude, Nov 2026), about 17 million lines of Lean.** Reported by Quanta (https://www.quantamagazine.org/update/169537/); experts are still checking it. No primary page found.
- **VP ≠ VNP proofs from both Anthropic and OpenAI (autumn 2026).** Reported by Quanta (same URL). Not checked.
- **Josef Urban, Munkres topology (Jan 2026).** About 130,000 lines in two weeks, in a set-theory proof assistant rather than Lean. Source: Tao's blog.
- **The Infinity Project (IFP, Aug 2025).** A proposed $112.5M five-year grant contest to formalise mathematics. It is a proposal, not funded. Source: https://ifp.org/the-infinity-project/
