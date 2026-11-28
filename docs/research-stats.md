# How much of mathematics is formalised? (as of 2026-11-27)

**Short answer:** about **0.1–0.5% of all published maths papers** (best guess about 0.2%) have any machine-checked formal version, either of the statement or of the proof. This is an order-of-magnitude estimate, not a measurement. Three things are measured:

- the size of the literature (5.2 million zbMATH documents);
- the share of **new** arXiv maths papers that mention a proof assistant in the abstract (0.67% in 2026, up from about 0.08% in 2025);
- the share of recent **Annals of Mathematics** papers whose main theorem has been stated in Lean (24%), or stated and proved (19%).

Coverage is very uneven. Combinatorics, number theory and logic run 2–3 times the average. Algebraic geometry, differential geometry, PDE and mathematical physics run well below it.

---

## 1. Size of the maths literature

| Source | Count | How measured |
|---|---|---|
| zbMATH Open, all documents | **5,225,724** | zbMATH API, `py:0-2100`, queried 2026-11-27 |
| zbMATH Open, published 2024 / 2025 | 124,220 / 131,769 | API `py:2024`, `py:2025` (2025 will still grow as indexing catches up) |
| zbMATH Open, published 2000–2026 | 3,156,304 | API `py:2000-2026` |
| MathSciNet | about 4.7 million publications ("over 4,684,020") | UPenn library page quoting 2026 figures. I could not confirm this on AMS's own site. Mayeux (arXiv 2606.03835) gives 4.5 M for 2025. MathSciNet adds about 100k records per year. |
| arXiv math, new articles per year (primary math, excludes cross-lists) | 2015: 31,296 · 2020: 39,091 · 2023: 39,999 · 2024: 43,442 · 2025: 46,225 · **2026 (to 27 Nov): 65,444** | arxiv.org/year/math/YYYY |
| arXiv math cross-lists per year | 2025: 9,536 · 2026: 12,035 | same pages |
| arXiv math, cumulative 1992–2026 | **about 703,000** primary articles | sum of the yearly pages |

**2026 is unusual.** Monthly arXiv math submissions were about 3,500–4,400 through 2025 and the first half of 2026. They then jumped to 8,919 (September), 9,465 (October) and 7,831 (November, partial). That is roughly double. The pages give no reason. It lines up in time with the large AI-generated maths releases (for example OpenAI's 722 manuscripts in October 2026), but I have not checked whether those caused it.

### arXiv listings per subject class (listing pages; cross-lists included, so classes overlap)

| Class | 2025 | 2026 (to 27 Nov) | | Class | 2025 | 2026 |
|---|---|---|---|---|---|---|
| math.AP (PDE) | 6,135 | 8,967 | | math.RT | 2,075 | 2,581 |
| math.OC | 6,741 | 8,515 | | math.ST | 2,474 | 3,372 |
| math.CO | 6,292 | 10,308 | | math.GR | 1,768 | 2,375 |
| math.MP (= math-ph) | 5,320 | 7,038 | | math.CA | 1,444 | 2,131 |
| math.PR | 4,983 | 7,037 | | math.GT | 1,557 | 1,900 |
| math.NA | 5,030 | 6,244 | | math.CV | 1,239 | 1,864 |
| math.NT | 3,732 | 5,501 | | math.RA | 1,417 | 1,859 |
| math.AG | 3,679 | 5,103 | | math.MG | 933 | 1,593 |
| math.IT | 3,820 | 5,067 | | math.LO | 1,160 | 1,541 |
| math.DG | 2,993 | 4,544 | | math.AT | 1,170 | 1,480 |
| math.DS | 3,160 | 4,312 | | math.AC | 1,016 | 1,349 |
| math.FA | 2,575 | 3,771 | | math.OA / SP / CT / QA | 812 / 751 / 822 / 973 | 1,248 / 1,211 / 1,046 / 1,226 |

### zbMATH by MSC top-level area

These counts come from zbMATH API queries `cc:NN`, which match a paper's primary **or** secondary classification. A paper can therefore count in several areas. The per-area counts add up to 7.5 M against 5.2 M real documents, so each paper is counted about 1.44 times on average. The full per-code list is in the domain table below. The largest areas are 35 PDE (455k), 68 Computer science (441k), 65 Numerical analysis (384k), 62 Statistics (324k), 90 Operations research (279k), 76 Fluid mechanics (274k), 60 Probability (268k), 05 Combinatorics (255k), 34 ODE (228k), 11 Number theory (192k) and 14 Algebraic geometry (120k).

---

## 2. Formal libraries and benchmark lists

| Item | Status | Source |
|---|---|---|
| Mathlib size | **142,199 definitions, 296,856 theorems, 772 contributors**. About 100.7 MB of Lean source in 8,739 files. Buzzard puts it at about 2.3 M lines. | mathlib.org/mathlib_stats.html; GitHub tree of `mathlib4` master; Xena blog |
| Mathlib by area (share of Lean source bytes) | Algebra 13.2%, Analysis 11.6%, CategoryTheory 11.2%, Topology 8.8%, RingTheory 8.3%, MeasureTheory 6.0%, Data 5.4%, LinearAlgebra 4.9%, Order 3.9%, NumberTheory 3.6%, Geometry 2.9%, Combinatorics 2.6%, GroupTheory 2.3%, AlgebraicGeometry 2.3%, Probability 2.0%, AlgebraicTopology 1.4%, FieldTheory 1.2%, everything else under 1% each | my count from the GitHub tree, 2026-11-27 |
| Mathlib undergraduate curriculum list | **399 of 566 topics done (70%)**, 167 still missing. Most of the missing ones are in numerical analysis (34 of 36 empty), distribution calculus (25 of 39) and multivariable calculus (24 of 41). | `docs/undergrad.yaml` in mathlib4 master, recounted 2026-11-27. A missing topic is one whose entry is **empty (130) or points to an external URL (37)**; mathlib.org/undergrad_todo.html lists both kinds as missing. An earlier count here (530, 94%) treated only the URL entries as missing. |
| Freek Wiedijk's "100 theorems" | **Lean 100/100**, HOL Light 99, Isabelle 95, Rocq 80, Metamath 75, Mizar 71. All 100 are done in at least one system. | cs.ru.nl/~freek/100 (last updated 2026-11-01) |
| How the Lean 100 was closed | The last one was **Fermat's Last Theorem**: done by Claude (Anthropic) in 11 days, finished 18 Aug 2026, announced 4 Sep 2026. It is about 13 M lines, sits outside Mathlib, and uses only Lean's three standard axioms. The Four Colour Theorem also exists in Lean, as AI-assisted ports of Gonthier's Rocq proof, outside Mathlib. | leanprover-community 100.html; anthropic.com; Xena blog |
| "1000+ theorems" list (Wikipedia-derived) | **243 of 1,179 entries formalised in Lean (21%)**, plus 1 with only the statement | leanprover-community 1000.html; `docs/1000.yaml` |
| Isabelle Archive of Formal Proofs | 1,061 entries, 618 authors, about 336k lemmas, about 5.7 M lines | isa-afp.org/statistics |
| Tau Ceti (AI-maintained library downstream of Mathlib, Lean FRO) | Buzzard says it is "slightly larger than Mathlib" (about 3 M lines). The project's own page gives no size. | Xena blog (Oct 2026); lean-lang.org/use-cases/tau-ceti |
| DeepMind Formal Conjectures | 7,559 statements in total (1,642 open conjectures, 2,923 solved problems, 2,994 supporting statements; arXiv 2605.13171 v2, 11 Nov 2026). arXiv 2610.18301 gives 3,604 as of 2 Oct 2026, a narrower count; the estimate in section 4 used 3,600, and using 7,559 does not move its range. 516 merged pull requests carry the `misformalization` label (GitHub search, 27 Nov 2026). | arXiv 2605.13171; arXiv 2610.18301; github.com/google-deepmind/formal-conjectures |
| Other 2026 landmarks | Sphere packing in dimensions 8 and 24 (Math Inc's "Gauss", Feb 2026, about 180k lines after cleanup per the repo; Hales gives about 200k). Global class field theory (about 1.2 M lines in 3 weeks with GPT "Sol"). Modularity lifting (A. Yang, about 250k lines). | EPFL/Math Inc; Xena blog |

---

## 3. Published estimates of the fraction of research that is formalised

There is **no published estimate for the whole literature**. The closest measured figures:

1. **Annals of Mathematics, 2020 to mid-2026** (Browning, Hristova, Ledvinka, Springer, Su, McKoen, Buzzard, arXiv 2610.18301, Oct 2026). Of 207 papers, the main theorem has been **stated** in Lean for 50 (24%). Formal **proofs** of 40 of those 50 were then submitted to LeanEval by 2 Oct 2026, mostly by AI provers. So **about 19% of recent Annals papers have a machine-checked main theorem**. The team also rated how hard each statement would be to formalise on a 1–5 scale. 153 of the 207 papers (74%) were rated 3 or harder, and only 3 of those have been stated so far. Statement coverage by area:

   | Area (MSC) | Annals papers | Statement formalised | % |
   |---|---|---|---|
   | Combinatorics | 13 | 8 | 62% |
   | Convex & discrete geometry | 10 | 6 | 60% |
   | Number theory | 50 | 20 | 40% |
   | Group theory | 20 | 8 | 40% |
   | Probability | 14 | 4 | 29% |
   | Manifolds & cell complexes | 10 | 2 | 20% |
   | Dynamical systems & ergodic theory | 21 | 4 | 19% |
   | Algebraic geometry | 54 | 8 | 15% |
   | Several complex variables | 15 | 2 | 13% |
   | Differential geometry | 27 | 3 | 11% |
   | PDE | 29 | 2 | 7% |
   | Topological groups, Lie groups | 16 | 0 | 0% |

   The authors say many areas cannot even be *stated* yet. Their examples are symplectic, Riemannian and Kähler geometry, Lie theory, intersection theory, infinity-categories, moduli stacks, automorphic representations and Shimura varieties.

2. **OpenAI's 722 AI-generated manuscripts (Oct 2026).** Buzzard reports that about 45% came with some Lean code. Other reports give 162 papers, or about 300 of 719, with the main result checked in Lean. The figures conflict.

3. **arXiv math 2026, my own count.** An arXiv advanced search for "Lean" in the abstract, restricted to the mathematics classification with cross-lists included, finds 519 papers in 2026 by announced date (551 by submitted date). That is **0.67%** of the 77,479 math articles plus cross-lists. Earlier years, by announced date: 2025 47 (about 0.08% of 55,761), 2024 29, 2023 18. (An earlier version of these notes had 55 and 30.) "Mathlib" in the abstract: 84 papers in 2026. Isabelle: 15. Coq: 5. This count is a **lower bound**, because many papers ship formal code without mentioning it in the abstract. It also has some noise: a few hits are AI or benchmark papers, not formalised maths.

4. **ArXivLean** (MathArena, April 2026) states theorems from recent arXiv papers. It drops any paper that needs definitions Mathlib lacks, and does not publish how many it dropped. The best models proved 7 of 41.

---

## 4. Domain table

**What each column means:**

- **zbMATH docs**: documents with any classification in those MSC codes. Because papers carry secondary codes, divide by about 1.44 for a rough count of distinct papers.
- **arXiv 2026 Lean rate**: share of 2026 arXiv listings in those classes whose abstract mentions "Lean". Measured, and a lower bound.
- **Annals statement %**: from table 3.1. A small sample of top-journal papers.
- **Whole-literature estimate**: share of *all* papers ever published in the area that have any formal artefact, either a statement or a proof. Derived as explained under the table.

| Domain (MSC codes; arXiv classes) | zbMATH docs (any class) | arXiv 2026 Lean rate | Annals statement % (n) | **Whole-literature estimate** | Confidence |
|---|---|---|---|---|---|
| Logic & set theory (03; LO) | 140k | 1.9% (30/1,541) | – | **~0.5%** (0.2–1.5%) | Low |
| Combinatorics & graph theory (05, 06; CO) | 300k | 1.7% (172/10,308) | 62% (13) | **~0.5%** (0.2–1%) | Medium |
| Number theory (11; NT) | 190k | 1.7% (96/5,501) | 40% (50) | **~0.5%** (0.2–1%) | Medium |
| Algebra: groups, rings, fields, linear, Lie, representation theory (08, 12–17, 20, 22; AC, GR, RA, RT, QA, KT) | 500k | 0.56% (55/9,788) | 40% group theory (20); 0% Lie groups (16) | **~0.2%** | Low–medium |
| Algebraic geometry (14; AG) | 120k | 0.25% (13/5,103) | 15% (54) | **<0.1%** | Medium |
| Category theory & homological algebra (18, 19; CT) | 50k | 0.48% (5/1,046) | – | **~0.15%** | Low |
| Real, complex & harmonic analysis (26–33, 40–44; CA, CV) | 555k | 0.93% (37/3,995) | 13% several complex variables (15) | **~0.3%** | Low |
| Functional analysis & operator theory (46, 47; FA, OA, SP) | 340k | 0.61% (38/6,230) | – | **~0.2%** | Low |
| ODE, PDE & dynamical systems (34, 35, 37, 39, 45; AP, DS) | 920k | 0.37% (49/13,279) | 7% PDE (29); 19% dynamical systems (21) | **~0.1%** | Medium |
| Geometry & topology (51–58; DG, GT, AT, GN, MG, SG) | 530k | 0.60% (65/10,759). Metric geometry alone 2.2%; differential geometry 0.22% | 60% convex/discrete (10); 11% differential (27); 20% manifolds (10) | **~0.2%** (discrete geometry higher, differential geometry lower) | Low |
| Probability & statistics (60, 62; PR, ST) | 590k | 0.59% (61/10,409) | 29% probability (14) | **~0.15%** | Low |
| Numerical analysis, optimisation & control (49, 65, 90, 93; NA, OC) | 1.0M | 0.40% (59/14,759) | – | **~0.1%** | Low |
| Mathematical physics & mechanics (70–86; math-ph) | 1.1M | not measured (arXiv tags it math-ph, which my tally missed) | – | **<0.05%** | Low |
| Computer science & information theory (68, 94; IT) | 600k | not measured (arXiv tags it cs.IT) | – | **~0.3%**, carried by the program-verification literature | Very low |
| **All maths** | **5.23M distinct** | **0.67%** (519/77,479) | **24% stated, 19% proved** (207) | **~0.2%** (0.1–0.5%) | Low |

### How the whole-literature column was derived

1. **Overall level.** I added up the formal work I could find against the 5.2 M documents:
   - Isabelle AFP: 1,061 entries, many formalising one paper or monograph.
   - Mathlib: about 300k theorems, mostly textbook material. Only a minority are a specific paper's main result.
   - Mizar, Rocq and HOL formalisation literature.
   - 2026 AI output: about 520 arXiv math papers mentioning Lean, about 300 of OpenAI's papers with Lean proofs, 3,600 Formal Conjectures statements, and the Annals statements.

   That is a few thousand to about 15,000 papers with any formal artefact, which is **0.1–0.3%** of the literature. I took **0.2%** as the centre, and widened the upper end of the stated range to **0.5%** to allow for formal work that nobody has counted (repositories, the AFP, Mathlib docstrings, Zulip threads; see "Biggest uncertainties").
2. **Per domain.** I multiplied 0.2% by the domain's 2026 arXiv Lean rate divided by the overall 0.67%. Combinatorics comes out at about 2.5 times the average, algebraic geometry at about 0.4 times. I then rounded and checked the result against the Annals ranking, which gives the same order: combinatorics, number theory and discrete geometry on top; PDE, differential geometry and Lie theory at the bottom. Logic got extra weight because of its long Mizar and Rocq history.
3. **What the estimate leaves out.** It counts *any* artefact. Formalised statements make up most of it, and fully checked proofs are fewer. It does not check that a formal statement means what the paper says. Formal Conjectures has merged 516 pull requests labelled as fixes for wrongly formalised statements (27 Nov 2026). The rates are also changing fast: the arXiv Lean rate rose about eightfold from 2025 to 2026, and autoformalisation now proves about 80% of the Annals statements that can be written down at all. So the share of *new* papers with a formal version is rising quickly. The share of the *whole* literature hardly moves, because 5 million older papers remain.

### Biggest uncertainties

- Nobody has counted how many existing papers have a formal artefact somewhere: in a GitHub repo, the AFP, a Mathlib docstring or a Zulip thread. The numerator is the weakest number here.
- The MathSciNet figure is second-hand.
- The zbMATH per-area counts overlap, because papers carry secondary codes.
- Searching abstracts for "Lean" undercounts papers that ship formal code without saying so in the abstract.

---

## Sources

- zbMATH Open API: https://api.zbmath.org/v1/document/_search?search_string=py%3A0-2100&results_per_page=1 (queried 2026-11-27; the bare endpoint returns HTTP 422)
- zbMATH overview paper: https://arxiv.org/abs/2410.06948
- MathSciNet 2026 figure: https://www.library.upenn.edu/detail/collection/mathscinet
- Mayeux, "Formalizing all indexed mathematics…": https://arxiv.org/abs/2606.03835
- arXiv yearly math counts: https://arxiv.org/year/math/2026 (and /2025, …)
- arXiv per-class listings: https://arxiv.org/list/math.CO/2026 (and other classes)
- arXiv advanced search (abstract "Lean", mathematics, 2026): https://arxiv.org/search/advanced
- Mathlib stats: https://mathlib.org/mathlib_stats.html
- Mathlib undergrad list: https://mathlib.org/undergrad.html and https://github.com/leanprover-community/mathlib4/blob/master/docs/undergrad.yaml
- Lean 100 theorems: https://leanprover-community.github.io/100.html
- Lean 1000+ theorems: https://leanprover-community.github.io/1000.html
- Freek Wiedijk's 100 theorems: https://www.cs.ru.nl/~freek/100/
- Isabelle AFP statistics: https://www.isa-afp.org/statistics/
- AnnalsChallenge paper: https://arxiv.org/abs/2610.18301
- Xena blog (Buzzard): https://xenaproject.wordpress.com/
- Anthropic FLT formalisation: https://www.anthropic.com/research/formalizing-fermats-last-theorem
- Tau Ceti: https://lean-lang.org/use-cases/tau-ceti
- Sphere packing formalisation: https://actu.epfl.ch/news/prof-viazovska-s-proofs-of-sphere-packing-formaliz/
- ArXivLean: https://matharena.ai/arxivlean/
- Paper2Lean (20 optimisation papers auto-formalised): https://arxiv.org/abs/2611.26272
- Epoch FrontierMath Erdős: https://epoch.ai/benchmarks/frontiermath-erdos
- OpenAI 722 papers coverage: https://tech-insider.org/openai-722-math-manuscripts-unreleased-model-2026/
