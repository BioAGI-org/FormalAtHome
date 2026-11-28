/* Formal@Home mockup: REAL numbers, taken from docs/research-*.md (seen 2026-11-27).
   Every item carries a source URL. "est" marks an estimate; "unconfirmed" marks a
   secondary source that was not checked against the project's own page. */
window.FAH_REAL = {
  // Drives the dot field, its caption and its text alternative (charts.js).
  literature: {
    zbmath: { value: 5225724, src: "https://api.zbmath.org/v1/document/_search?search_string=py%3A0-2100&results_per_page=1" },
    share: { centre: 0.2, low: 0.1, high: 0.5 } // estimate, % of all papers
  },

  tiles: [
    { label: "Mathlib theorems", value: "296,856", sub: "plus 142,199 definitions, 772 contributors",
      src: "https://mathlib.org/mathlib_stats.html" },
    { label: "Wiedijk's 100 theorems done in Lean", value: "100 / 100", meter: 1,
      sub: "the last one was Fermat's Last Theorem, Sep 2026", src: "https://www.cs.ru.nl/~freek/100/" },
    { label: "\"1000+ theorems\" list done in Lean", value: "243 / 1,179", meter: 243 / 1179,
      sub: "21% of the Wikipedia-derived list", src: "https://leanprover-community.github.io/1000.html" },
    { label: "Undergraduate curriculum in Mathlib", value: "399 / 566", meter: 399 / 566,
      sub: "70% of topics; largest gaps in numerical analysis, distributions, multivariable calculus", src: "https://mathlib.org/undergrad.html" },
    { label: "Recent Annals papers, main theorem stated in Lean", value: "24%", meter: 0.24,
      sub: "50 of 207 papers (2020 to mid-2026); 19% also proved", src: "https://arxiv.org/abs/2610.18301" },
    { label: "New arXiv maths papers mentioning Lean (2026)", value: "0.67%", meter: 0.0067,
      sub: "519 of 77,479 abstracts; a lower bound", src: "https://arxiv.org/search/advanced" }
  ],

  /* Domain table. est = whole-literature estimate (% of all papers with any formal artefact).
     lt = shown as "<". arxiv = measured 2026 arXiv Lean rate (%), null = not measured.
     docs = zbMATH documents with any classification in the area. */
  domains: [
    { name: "Logic & set theory", est: 0.5, lo: 0.2, hi: 1.5, arxiv: 1.9, docs: 140000, conf: "Low", annals: null },
    { name: "Combinatorics & graph theory", est: 0.5, lo: 0.2, hi: 1.0, arxiv: 1.7, docs: 300000, conf: "Medium", annals: "62% (n=13)" },
    { name: "Number theory", est: 0.5, lo: 0.2, hi: 1.0, arxiv: 1.7, docs: 190000, conf: "Medium", annals: "40% (n=50)" },
    { name: "Real, complex & harmonic analysis", est: 0.3, arxiv: 0.93, docs: 555000, conf: "Low", annals: "13% several complex variables (n=15)" },
    { name: "Computer science & info. theory", est: 0.3, arxiv: null, docs: 600000, conf: "Very low", annals: null },
    { name: "Algebra & representation theory", est: 0.2, arxiv: 0.56, docs: 500000, conf: "Low–medium", annals: "40% group theory (n=20); 0% Lie groups (n=16)" },
    { name: "Functional analysis & operator theory", est: 0.2, arxiv: 0.61, docs: 340000, conf: "Low", annals: null },
    { name: "Geometry & topology", est: 0.2, arxiv: 0.60, docs: 530000, conf: "Low", annals: "60% convex/discrete; 11% differential" },
    { name: "Category theory & homological algebra", est: 0.15, arxiv: 0.48, docs: 50000, conf: "Low", annals: null },
    { name: "Probability & statistics", est: 0.15, arxiv: 0.59, docs: 590000, conf: "Low", annals: "29% probability (n=14)" },
    { name: "ODE, PDE & dynamical systems", est: 0.1, arxiv: 0.37, docs: 920000, conf: "Medium", annals: "7% PDE (n=29); 19% dynamics (n=21)" },
    { name: "Numerical analysis & optimisation", est: 0.1, arxiv: 0.40, docs: 1000000, conf: "Low", annals: null },
    { name: "Algebraic geometry", est: 0.08, lt: 0.1, arxiv: 0.25, docs: 120000, conf: "Medium", annals: "15% (n=54)" },
    { name: "Mathematical physics & mechanics", est: 0.04, lt: 0.05, arxiv: null, docs: 1100000, conf: "Low", annals: null }
  ],
  arxivLean: {
    years: [
      { year: "2023", n: 18 }, { year: "2024", n: 29 }, { year: "2025", n: 47 }, { year: "2026*", n: 519 }
    ],
    src: "https://arxiv.org/search/advanced",
    dates: "announced"
  },

  annals: {
    rows: [
      ["Combinatorics", 13, 8], ["Convex & discrete geometry", 10, 6], ["Number theory", 50, 20],
      ["Group theory", 20, 8], ["Probability", 14, 4], ["Manifolds & cell complexes", 10, 2],
      ["Dynamical systems", 21, 4], ["Algebraic geometry", 54, 8], ["Several complex variables", 15, 2],
      ["Differential geometry", 27, 3], ["PDE", 29, 2], ["Topological & Lie groups", 16, 0]
    ],
    src: "https://arxiv.org/abs/2610.18301"
  },

  /* Lines of Lean (log scale). primary=false means secondary or unconfirmed. */
  sizes: [
    { name: "Strong PNT (Math Inc, Gauss)", lines: 25000, primary: true, src: "https://math-inc.github.io/strongpnt", note: "about 25,000 lines; about 1,100 theorems and definitions" },
    { name: "Sphere packing, dims 8 & 24 (Gauss)", lines: 180000, primary: true, src: "https://github.com/math-inc/Sphere-Packing-Lean", note: "about 180,000 lines after cleanup (peak about 500,000)" },
    { name: "Ternary Goldbach (Helfgott's proof)", lines: 194000, primary: false, src: "https://eu.36kr.com/zh/p/4067629942707072", note: "194,000 lines including scripts and documentation (secondary report)" },
    { name: "Global class field theory (GPT \"Sol\")", lines: 1200000, primary: false, src: "https://xenaproject.wordpress.com/2026/07/20/human-mathematicians-are-being-outcounterexampled/", note: "about 1.2 million lines in 3 weeks, per the Xena blog (20 Jul 2026)" },
    { name: "Mathlib", lines: 2500000, primary: false, src: "https://terrytao.wordpress.com/2026/10/09/what-mathematicians-should-know-about-the-lean-theorem-proverquestions-of-reliability-and-ai/", note: "about 2.3–2.5 million lines (Buzzard; Hales, guest post on Tao's blog)" },
    { name: "Tau Ceti (AI-maintained library)", lines: 3000000, primary: false, src: "https://xenaproject.wordpress.com/2026/10/16/how-to-formalize-all-of-mathematics/", note: "\"slightly larger than Mathlib\", about 3 million lines, per Avigad, Buzzard et al. (Xena guest post)" },
    { name: "AlphaProof Code: Signal protocol code", lines: 6000000, primary: false, src: "https://deepmind.google/blog/introducing-alphaproof-code/", note: "\"over six million\" lines per secondary reports; the linked DeepMind post gives no line count" },
    { name: "Fermat's Last Theorem (Claude)", lines: 13000000, primary: true, src: "https://www.anthropic.com/research/formalizing-fermats-last-theorem", note: "about 13 million lines in 11 days" },
    { name: "Generalised Riemann hypothesis claim", lines: 17000000, primary: false, src: "https://www.quantamagazine.org/update/169537/", note: "about 17 million lines; several teams have checked the Lean, but there is no human-readable proof yet (Quanta)" },
    { name: "Finite simple groups (Axiom)", lines: 43100000, primary: false, src: "https://unite.ai/axiom-math-releases-43-1m-line-lean-proof-of-group-classification", note: "43.1 million lines, secondary report; not yet independently re-checked" }
  ],

  timeline: [
    { date: "25 Sep 2024", title: "Equational Theories Project launches", by: "Terence Tao and community", src: "https://github.com/teorth/equational_theories" },
    { date: "14 Apr 2025", title: "22,028,942 magma implications settled", by: "Equational Theories Project", src: "https://arxiv.org/abs/2512.07087" },
    { date: "18 Jul 2025", title: "Carleson's theorem, no sorry", by: "Floris van Doorn and 25 contributors", src: "https://github.com/fpvandoorn/carleson" },
    { date: "Sep 2025", title: "Strong Prime Number Theorem", by: "Math Inc, Gauss agent", src: "https://math-inc.github.io/strongpnt", ai: true },
    { date: "12 Nov 2025", title: "AlphaProof published in Nature", by: "Google DeepMind", src: "https://doi.org/10.1038/s41586-025-09833-y", ai: true },
    { date: "Feb–Mar 2026", title: "Sphere packing in dimensions 8 and 24", by: "Viazovska, Hariharan; Gauss", src: "https://github.com/math-inc/Sphere-Packing-Lean", ai: true },
    { date: "May 2026", title: "9 open Erdős problems solved formally", by: "AlphaProof Nexus", src: "https://arxiv.org/abs/2605.22763", ai: true },
    { date: "10 Aug 2026", title: "Zeta zeros on the critical line: 41.6% → 67.2%", by: "Anthropic", src: "https://www.anthropic.com/research/riemann-zeta", ai: true },
    { date: "4 Sep 2026", title: "Fermat's Last Theorem in Lean", by: "Anthropic, dozens of Claude agents", src: "https://github.com/anthropics/fermats-last-theorem", ai: true },
    { date: "8 Sep 2026", title: "Navier–Stokes blowup with forcing, Lean proof disputed against the paper", by: "OpenAI", src: "https://openai.com/index/navier-stokes-solution/", ai: true },
    { date: "6 Oct 2026", title: "Poincaré conjecture preprint", by: "Zhang, Delaval, …, Dong", src: "https://arxiv.org/abs/2610.08329", ai: true },
    { date: "26 Oct 2026", title: "Classification of Finite Simple Groups claimed", by: "Axiom Math", src: "https://github.com/AxiomMath/CFSG", ai: true },
    { date: "16 Nov 2026", title: "Ternary Goldbach full build, conditional", by: "calr3, with Claude Code", src: "https://github.com/calr3/ternary-goldbach", ai: true }
  ],

  /* kind: human | ai | library | method */
  projects: [
    { name: "Mathlib", kind: "library", lead: "Lean community", status: "Active",
      what: "The main Lean 4 maths library. Formal@Home stages its work for upstreaming into Mathlib.",
      nums: [["296,856", "theorems"], ["142,199", "definitions"], ["772", "contributors"]],
      url: "https://mathlib.org/mathlib_stats.html" },
    { name: "Equational Theories Project", kind: "human", lead: "Terence Tao and community", status: "Done",
      what: "Settled every implication between the 4,694 simplest equational laws for magmas.",
      nums: [["22,028,942", "implications"], ["4,694", "laws"], ["34", "paper authors"]],
      url: "https://github.com/teorth/equational_theories" },
    { name: "Fermat's Last Theorem (Claude)", kind: "ai", lead: "Anthropic; reviewed by Kevin Buzzard", status: "Done",
      what: "The first complete Lean proof of Fermat's Last Theorem, via Darmon–Diamond–Taylor. It is a frozen research artefact.",
      nums: [["~13M", "lines of Lean"], ["11", "days"], ["1,052,234", "declarations re-checked"]],
      url: "https://github.com/anthropics/fermats-last-theorem",
      caveat: "Buzzard says none of the 13 million lines can enter Mathlib as they stand (secondary report)." },
    { name: "FLT at Imperial", kind: "human", lead: "Kevin Buzzard", status: "Active",
      what: "A human-led, modern Wiles/Taylor–Wiles proof of Fermat's Last Theorem, funded until September 2029.",
      nums: [["1,716", "commits"], ["1.1k", "stars"]],
      url: "https://github.com/ImperialCollegeLondon/FLT" },
    { name: "Formal Conjectures", kind: "library", lead: "Google DeepMind and community", status: "Active",
      what: "Open conjectures and solved problems stated in Lean. It is a benchmark for AI provers.",
      nums: [["7,559", "statements"], ["1,642", "open conjectures"], ["516", "misformalisation fixes merged (27 Nov 2026)"]],
      url: "https://github.com/google-deepmind/formal-conjectures" },
    { name: "Erdős problems database", kind: "human", lead: "Terence Tao's repo (site by Thomas Bloom)", status: "Active",
      what: "Status, literature and formalisation for every Erdős problem.",
      nums: [["1,221", "problems"], ["1,024", "statements in Lean"], ["323", "solutions in Lean"]],
      url: "https://github.com/teorth/erdosproblems/blob/main/STATISTICS.md" },
    { name: "Polynomial Freiman–Ruzsa", kind: "human", lead: "Terence Tao and community", status: "Done",
      what: "Marton's conjecture in Lean, then with the exponent lowered from 12 to 11.",
      nums: [["1,844", "commits"], ["245", "stars"]],
      url: "https://github.com/teorth/pfr" },
    { name: "Carleson's theorem", kind: "human", lead: "Floris van Doorn", status: "Done",
      what: "Pointwise convergence of Fourier series, finished in under 13 months.",
      nums: [["26", "named contributors"], ["0", "sorry"]],
      url: "https://github.com/fpvandoorn/carleson" },
    { name: "Strong Prime Number Theorem", kind: "ai", lead: "Math, Inc. (Gauss agent)", status: "Done",
      what: "Met a challenge Tao and Kontorovich set in Jan 2024.",
      nums: [["~25,000", "lines"], ["~1,100", "theorems & defs"]],
      url: "https://math-inc.github.io/strongpnt",
      caveat: "A Zulip thread reportedly notes lemmas that were stated wrongly (unconfirmed)." },
    { name: "Sphere packing in dimensions 8 and 24", kind: "ai", lead: "Viazovska, Hariharan; Math Inc's Gauss", status: "Done",
      what: "The E8 and Leech lattices are the densest packings. Gauss found two errors in the sources.",
      nums: [["5", "days for dim 8"], ["~180k", "lines after cleanup"], ["2", "source errors found"]],
      url: "https://github.com/math-inc/Sphere-Packing-Lean" },
    { name: "Classification of Finite Simple Groups", kind: "ai", lead: "Axiom Math", status: "Claimed",
      what: "A claimed complete Lean proof, built on Mathlib and Tau Ceti. It has no sorry and uses the 3 standard axioms.",
      nums: [["96", "errors in 47 papers (Quanta)"], ["43.1M", "lines (unconfirmed)"]],
      url: "https://github.com/AxiomMath/CFSG",
      caveat: "Not yet independently re-checked." },
    { name: "Ternary Goldbach", kind: "ai", lead: "calr3, with Claude Code; Helfgott", status: "Conditional",
      what: "Every odd number above 5 is a sum of three primes, given two numerical inputs.",
      nums: [["438", "commits"], ["16 Nov", "full build passed"]],
      url: "https://github.com/calr3/ternary-goldbach",
      caveat: "The main branch has not yet passed the Comparator statement checker." },
    { name: "Zeta zeros on the critical line", kind: "ai", lead: "Anthropic; Eric Easley with Claude", status: "Done",
      what: "Raised the proven share of zeros on the critical line, with a Lean proof that passes Comparator.",
      nums: [["41.6% → 67.2%", "proven share"]],
      url: "https://www.anthropic.com/research/riemann-zeta" },
    { name: "AlphaProof Nexus", kind: "ai", lead: "Google DeepMind", status: "Done",
      what: "Language-model agents that search for Lean proofs of research problems.",
      nums: [["9 / 353", "open Erdős problems"], ["44 / 492", "OEIS conjectures"]],
      url: "https://arxiv.org/abs/2605.22763" },
    { name: "ATLAS (AutoformBot)", kind: "library", lead: "Meta", status: "Active",
      what: "Lean libraries generated by AI from 26 open-access textbooks.",
      nums: [["45,000+", "declarations"], ["26", "textbooks"]],
      url: "https://github.com/facebookresearch/atlas-lean" },
    { name: "Tau Ceti", kind: "library", lead: "Lean FRO and Mathlib Initiative", status: "Active",
      what: "An AI-generated library for \"all of basic mathematics\". Humans write roadmaps and AI reviewers check statements.",
      nums: [["Burnside", "p^a q^b theorem"], ["Schur–Weyl", "duality"]],
      url: "https://lean-lang.org/use-cases/tau-ceti" },
    { name: "Navier–Stokes with forcing", kind: "ai", lead: "OpenAI", status: "Checked; fidelity disputed",
      what: "Finite-time blowup with a smooth applied force; the Lean work took 17 hours.",
      nums: [["17 h", "Lean work"], ["5 vs 4", "derivatives, Lean vs paper"]],
      url: "https://openai.com/index/navier-stokes-solution/",
      caveat: "A critique (arXiv 2610.08144) says the Lean proof does not follow the written proof. In one lemma, the Lean proof uses 5 extra derivatives where the paper uses 4." },
    { name: "PNT+ / explicit number theory", kind: "human", lead: "Alex Kontorovich and Terence Tao", status: "Active",
      what: "The Prime Number Theorem with the classical error term and in arithmetic progressions. The stretch goal is Chebotarev.",
      nums: [["3,527", "commits"], ["357", "stars"]],
      url: "https://github.com/AlexKontorovich/PrimeNumberTheoremAnd" },
    { name: "Safe Autoformalization: Sufficiency and Necessity with Entailment Graphs", kind: "method", lead: "Acar and Goldweber, Amazon Web Services", status: "Preprint",
      what: "Orders candidate formalisations by logical strength and asks a language model one yes-or-no question about each step between two candidates. Formal@Home's plan for versions that disagree builds on it.",
      nums: [["20 of 20", "expert-checked cases where the chosen rule was never too weak"], ["5 of 20", "too weak with majority vote"], ["2 of 20", "too weak with Universal Self-Consistency"], ["11 of 20", "too weak or no answer without the graph"]],
      url: "https://arxiv.org/abs/2611.31571",
      caveat: "A 2026 arXiv preprint. The tests use cloud security rules that a solver can decide, not maths, with 20 expert-checked cases and 152 more statements checked without an expert." }
  ]
};
