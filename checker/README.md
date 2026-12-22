# Checker

This command checks Lean proofs that relate two versions of a statement, or that prove one statement.
It writes a JSON report. It runs on one Linux machine and, for now, only on our own files.

```bash
export FAH_PACKAGES=/path/to/project/.lake/packages    # holds a built Mathlib; mounted read-only

uv run checker/check.py relate --a A.lean --a-decl FAH.A.t --b B.lean --b-decl FAH.B.t \
    --ab AB.lean --ba BA.lean --out report.json        # one of --ab and --ba is enough
uv run checker/check.py prove --statement S.lean --decl FAH.A.t --proof P.lean --out report.json

uv run --with pytest --with pytest-xdist pytest checker/tests -n 6    # without -n: one after the other
```

It needs Lean v4.35.0 under `~/.elan`, Mathlib at tag v4.35.0 with its pinned dependencies, `bwrap`,
a systemd user session, `git` and `/usr/bin/python3`. `--seconds 600` and `--memory 8G` limit each
step, and `--keep` keeps the job folder. `--out` must end in `.json`. Logs go in a folder beside the
report, which the next run with the same `--out` deletes, so give each run its own. The tests take about 4
minutes with `-n 6`, and longer without it.

## Files to submit

A **statement** has no import or only `import Mathlib`, then `FAH...` namespaces, docstrings and `def`s.
The target is a `def ... : Prop` in a fixed universe: `Type`, not `Type*`. These tricks, which
make a file read one way and mean another, are refused:

- `open`, so names are written in full, and a `def` that would hide an existing name, such as a
  `Nat.Prime` of your own;
- letters outside Latin, common Greek and subscripts in names, because Greek capital Nu looks like
  `N`. `ν` is refused too, because it looks like `v`;
- characters that hide or reorder text, anywhere in the file.

Most everyday Mathlib notation is allowed. Definitions by cases, `match`, `abbrev`, `structure`, `inductive`, `instance`,
`variable`, `section`, attributes and tactics are not, on purpose: write a plain `def`. If other honest
notation is refused, the log names it, and it can be added to the list in `StatementFilter.lean`.

A **proof** imports the statements as `A` and `B` and proves the goal under its fixed name:

| mode | imports | theorem |
| --- | --- | --- |
| `relate --ab` | `A`, `B` | `goal_ab : FAH.A.t → FAH.B.t` |
| `relate --ba` | `A`, `B` | `goal_ba : FAH.B.t → FAH.A.t` |
| `prove` | `A` | `goal : FAH.A.t` |

## What happens

1. Confirm the Lean and Mathlib versions, and that Lean loads Mathlib in the sandbox.
2. Parse each statement without running it, and refuse anything not on the list.
3. Compile each statement alone. Then compile our own goal file, and then the proof.
4. Export all of them as data. `exports.py` requires the goal to be exactly the wanted one, made of
   the same declarations as the statements compiled alone. Lean's own arithmetic and the three axioms
   must be the same as in Lean's library.
5. `lake comparator` compares the proof with the goal, allows only `propext`, `Classical.choice` and
   `Quot.sound`, and checks the proof again with Lean's kernel.

Every step that touches a submitted file has its own `bwrap` sandbox with no network and no home
folder, and `systemd` limits on time, memory and processes. Step 4 is there because comparator alone
can be fooled: a statement can redefine how the goal is read. `tests/` shows it.

## The report

| exit | result | meaning |
| --- | --- | --- |
| 0 | `accepted` | every submitted proof was accepted |
| 1 | `rejected` | the step and the reason are in the report |
| 2 | | wrong usage; no report |
| 3 | `resource_limit` | out of time, memory or disk allowance; says nothing about the proof |
| 4 | `infrastructure_error` | our setup failed; says nothing about the proof |

With two different results, the exit code is the one lowest in this table. `relation` is `both`,
`a_to_b`, `b_to_a`, `none_proved` or `undetermined`. `uses_hypothesis` says whether an accepted proof
visibly uses its hypothesis. When it is `false` or `"unknown"`, `needs_human` is `true`.

## What it does not claim

- That a statement matches its paper, or is interesting or non-trivial. The filter stops the tricks we
  know, but a badly chosen `def` or comment can still mislead, so a person must read every `def`.
- That two authors worked independently or blind.
- That `uses_hypothesis: true` shows a real link. `fun h => (fun _ => proof) h` gets `true` and
  throws `h` away. A person must read every proof that relates two statements.
- That A and B differ when no proof was found.
- That it is safe for strangers' code. The sandbox shares this machine's kernel, and one step can
  fill the disk with many files.
- That it is fast. One direction takes seconds for core Lean, a minute or so with Mathlib, and took
  9 minutes for the Riemann hypothesis, whose definitions export as 350 MB files. Use a larger
  `--seconds` for such statements.
- That the compiled Mathlib matches its source. Setup compares git commits only.
- That a report is authentic. Nothing is signed.
