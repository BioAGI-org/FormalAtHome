#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = []
# ///
"""Check Lean proofs that relate two statements, or that prove one.

    uv run checker/check.py relate --a A.lean --a-decl FAH.A.t --b B.lean --b-decl FAH.B.t \\
        [--ab AB.lean] [--ba BA.lean] --out report.json
    uv run checker/check.py prove --statement S.lean --decl FAH.A.t --proof P.lean --out report.json

Exit codes: 0 every submitted proof accepted, 1 rejected, 2 wrong usage, 3 time or memory limit,
4 setup failure. README.md says what the report does and does not mean.
"""

import argparse
import contextlib
import hashlib
import json
import os
import re
import secrets
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import time
from pathlib import Path

LEAN = "4.35.0"
MATHLIB = "56a005855ea17e0b0958f73ec801ae140b0a1679"  # tag v4.35.0
AXIOMS = ["propext", "Classical.choice", "Quot.sound"]
# What `lake comparator` itself exports beside the theorem (Lake/CLI/Check.lean in Lean v4.35.0).
PRIMITIVES = """Quot Quot.mk Quot.lift Quot.ind Nat.add Nat.sub Nat.mul Nat.pow Nat.gcd Nat.div Nat.mod
Nat.beq Nat.ble Nat.land Nat.lor Nat.xor Nat.shiftLeft Nat.shiftRight String.ofList Char.ofNat List
eagerReduce Nat String String.mk Char optParam autoParam semiOutParam outParam""".split() + AXIOMS

HERE = Path(__file__).resolve().parent
ELAN = Path(os.environ.get("ELAN_HOME") or Path.home() / ".elan")
TOOLCHAIN = ELAN / f"toolchains/leanprover--lean4---v{LEAN}"
MAX_SOURCE = 1_000_000  # bytes in one submitted file
MAX_OUTPUT = 2_000_000_000  # bytes in one file written by a step
NAME = re.compile(r"[^\W\d][\w']*(\.[^\W\d][\w']*)*")
REFUSED = 10  # exit code of StatementFilter.lean when it refuses a file
TASKS = 256  # processes and threads in one step
FULL = 199  # exit code of a step that ran into TASKS
# systemd does not report that limit, so this shell, outside the sandbox, reads the counter "max N".
# It uses only built-in commands, because at the limit it cannot start another process.
WATCH = f""""$@"; code=$?; IFS=: read -r _ _ group </proc/self/cgroup
read -r _ hits <"/sys/fs/cgroup$group/pids.events"; [ $code = 0 ] || [ "$hits" = 0 ] || exit {FULL}; exit $code"""

ACCEPTED, REJECTED, LIMIT, INFRA, NOT_SUBMITTED = (
    "accepted", "rejected", "resource_limit", "infrastructure_error", "not_submitted")
EXIT = {INFRA: 4, LIMIT: 3, REJECTED: 1, ACCEPTED: 0}  # worst first


class Stop(Exception):
    """A step did not succeed. `result` is one of the results above."""

    def __init__(self, result, step, reason):
        super().__init__(reason)
        self.verdict = {"result": result, "step": step, "reason": reason}


class Usage(Exception):
    pass


def read_source(path: Path) -> bytes:
    if path.suffix != ".lean":
        raise Usage(f"{path}: not a .lean file")
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    except OSError as error:
        raise Usage(f"{path}: {error.strerror} (links are refused)") from None
    with open(fd, "rb") as file:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise Usage(f"{path}: not a regular file")
        data = file.read(MAX_SOURCE)
    if len(data) == MAX_SOURCE:
        raise Usage(f"{path}: must be under {MAX_SOURCE} bytes")
    return data


class Job:
    """One check: a private folder, and steps that each run in their own sandbox."""

    def __init__(self, folder: Path, logs: Path, packages: Path | None, seconds: int, memory: str):
        self.folder, self.logs, self.packages = folder, logs, packages
        self.seconds, self.memory = seconds, memory
        self.id = secrets.token_hex(4)
        self.steps = []
        self.lean = self.mathlib = None  # the versions found, for the report
        self.libraries = {}  # compiled package folder -> where the sandbox sees it

    def sandbox(self, inputs: dict[Path, str], output: Path | None) -> list[str]:
        """No network, no home folder, an empty environment, and one writable folder."""
        # `env -i`: --clearenv alone leaves the caller's variables readable in /proc/1/environ.
        args = ["/usr/bin/env", "-i", shutil.which("bwrap"), "--unshare-all", "--die-with-parent",
                "--new-session", "--cap-drop", "ALL",
                "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin",
                "--symlink", "usr/lib", "/lib", "--symlink", "usr/lib64", "/lib64",
                "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp", "--dir", "/olean",
                "--ro-bind", str(TOOLCHAIN), "/lean"]
        for source, target in (self.libraries | inputs).items():
            args += ["--ro-bind", str(source), target]
        if output:
            args += ["--bind", str(output), "/out"]
        lean_path = ":".join(["/olean", *self.libraries.values()])
        return args + ["--remount-ro", "/", "--chdir", "/tmp", "--setenv", "PATH", "/lean/bin:/usr/bin",
                       "--setenv", "HOME", "/tmp", "--setenv", "LEAN_PATH", lean_path,
                       "--setenv", "LEAN_ABORT_ON_PANIC", "1", "--"]

    def run(self, step: str, command: list[str], inputs: dict[Path, str], *,
            output: Path | None = None, stdout: Path | None = None, rejects=None):
        """Run one step under systemd limits. `rejects` lists the exit codes that count against the
        submission (default: all of them); any other failure is ours."""
        unit = f"fah-check-{self.id}-{step}.service"
        log = self.logs / f"{step}.log"
        limits = [f"RuntimeMaxSec={self.seconds}", "TimeoutStopSec=5", f"MemoryMax={self.memory}", "MemorySwapMax=0",
                  "OOMPolicy=kill", f"TasksMax={TASKS}", f"LimitFSIZE={MAX_OUTPUT}", "LimitCORE=0"]
        entry = {"step": step, "seconds": None, "log": str(log), "result": INFRA}
        self.steps.append(entry)
        started = time.monotonic()
        try:
            with log.open("wb") as log_file, (stdout.open("wb") if stdout else contextlib.nullcontext()) as out_file:
                code = subprocess.run(
                    ["systemd-run", "--user", "--quiet", "--wait", "--pipe", f"--unit={unit}",
                     *(f"--property={limit}" for limit in limits), "--", "/bin/sh", "-c", WATCH, "watch",
                     *self.sandbox(inputs, output), *command],
                    stdin=subprocess.DEVNULL, stdout=out_file or log_file, stderr=log_file).returncode
            result, reason = (ACCEPTED, None) if code == 0 else self.explain(unit, rejects)
        finally:
            entry["seconds"] = round(time.monotonic() - started, 2)
            for verb in ("stop", "reset-failed"):
                subprocess.run(["systemctl", "--user", verb, unit], capture_output=True)
        entry["result"] = "ok" if result == ACCEPTED else result
        if result != ACCEPTED:
            raise Stop(result, step, reason)

    def explain(self, unit: str, rejects) -> tuple[str, str]:
        """Why a unit failed. Exit code 1 alone cannot tell a timeout from a rejection."""
        shown = subprocess.run(["systemctl", "--user", "show", unit, "-p", "LoadState,Result,ExecMainStatus"],
                               capture_output=True, text=True).stdout
        state = dict(line.split("=", 1) for line in shown.splitlines())
        result, code = state.get("Result"), int(state.get("ExecMainStatus") or 0)
        if state.get("LoadState") != "loaded":
            return INFRA, "the sandbox could not be started"
        if result == "timeout":
            return LIMIT, f"over the time limit of {self.seconds} s"
        if result == "oom-kill":
            return LIMIT, f"over the memory limit of {self.memory}"
        if result == "exit-code" and code == 128 + signal.SIGXFSZ:
            return LIMIT, f"wrote a file over {MAX_OUTPUT} bytes"
        if result == "exit-code" and code == FULL:
            return LIMIT, f"over the limit of {TASKS} processes and threads"
        if shutil.disk_usage(self.folder).free < MAX_OUTPUT:
            return INFRA, "the disk is nearly full"
        if result == "exit-code" and (rejects is None or code in rejects):
            return REJECTED, f"exit code {code}, see the log"
        return INFRA, f"unexpected end: {result}, exit code {code}"

    # Setup

    def setup(self):
        """Confirm the versions, and that Lean can load Mathlib inside the sandbox."""
        def need(condition, reason):
            if not condition:
                raise Stop(INFRA, "setup", reason)

        for tool in ("bwrap", "systemd-run", "systemctl", "git", "which"):
            need(shutil.which(tool), f"{tool} is not installed")
        need((TOOLCHAIN / "bin/lean").is_file(), f"Lean v{LEAN} is not installed")
        need(self.packages and self.packages.is_dir(), "no packages folder: use --packages or FAH_PACKAGES")
        self.mathlib = self.commit("mathlib")
        need(self.mathlib == MATHLIB, f"Mathlib is not at commit {MATHLIB}")
        manifest = json.loads((self.packages / "mathlib/lake-manifest.json").read_text())
        for package in manifest["packages"]:
            need(self.commit(package["name"]) == package["rev"], f"{package['name']} is not at Mathlib's pin")
        for name in ("mathlib", *(package["name"] for package in manifest["packages"])):
            folder = self.packages / name / ".lake/build/lib/lean"
            if folder.is_dir():  # tools Mathlib does not import may be unbuilt
                self.libraries[folder] = f"/packages/{name}"
        probe = self.write("Setup.lean", f'import Mathlib\n#guard Lean.versionString == "{LEAN}"\n')
        self.run("setup", ["lean", "/src/Setup.lean"], {probe: "/src/Setup.lean"}, rejects=())
        self.lean = LEAN
        self.run("setup-export", ["leanexport", "Init", "--", *PRIMITIVES], {}, stdout=self.folder / "Base.ndjson",
                 rejects=())

    def commit(self, package: str) -> str | None:
        done = subprocess.run(["git", f"--git-dir={self.packages / package / '.git'}", "rev-parse", "HEAD"],
                              capture_output=True, text=True)
        return done.stdout.strip() or None

    # Steps

    def write(self, name: str, text: str | bytes) -> Path:
        path = self.folder / name
        path.write_bytes(text.encode() if isinstance(text, str) else text)
        return path

    def oleans(self, modules) -> dict[Path, str]:
        return {self.folder / f"{m}.out/{m}.olean": f"/olean/{m}.olean" for m in modules}

    def filter(self, module: str):
        self.run(f"{module}-filter", ["lean", "--run", "/StatementFilter.lean", "/src.lean"],
                 {HERE / "StatementFilter.lean": "/StatementFilter.lean", self.folder / f"{module}.lean": "/src.lean"},
                 rejects={REFUSED})

    def compile(self, module: str, imports=(), options=()):
        output = self.folder / f"{module}.out"
        output.mkdir()
        source = f"/src/{module}.lean"
        self.run(f"{module}-compile", ["lean", *options, "-R", "/src", "-o", f"/out/{module}.olean", source],
                 {self.folder / f"{module}.lean": source, **self.oleans(imports)}, output=output)
        olean = output / f"{module}.olean"
        if olean.is_symlink() or not olean.is_file():  # code in the file may have swapped it
            raise Stop(REJECTED, f"{module}-compile", "Lean wrote no regular .olean file")

    def export(self, module: str, names, imports=()):
        self.run(f"{module}-export", ["leanexport", module, "--", *names], self.oleans([*imports, module]),
                 stdout=self.folder / f"{module}.ndjson")

    def compare(self, theorem: str, goal: str, proof: str, statements: dict[str, str]) -> dict:
        """Our own check of the goal, by exports.py in the same kind of sandbox."""
        step, answer = f"{theorem}-compare", self.folder / f"{theorem}.json"
        files = {self.folder / f"{m}.ndjson": f"/{m}.ndjson" for m in (*statements, goal, proof, "Base")}
        command = ["/usr/bin/python3", "-I", "/exports.py", "--theorem", theorem,
                   "--base", "/Base.ndjson", "--goal", f"/{goal}.ndjson", "--proof", f"/{proof}.ndjson"]
        for module, decl in statements.items():
            command += ["--statement", decl, f"/{module}.ndjson"]
        self.run(step, command, {HERE / "exports.py": "/exports.py", **files}, stdout=answer, rejects=())
        found = json.loads(answer.read_text())
        if found["problems"]:
            self.steps[-1]["result"] = REJECTED
            raise Stop(REJECTED, step, "; ".join(found["problems"]))
        return found

    def comparator(self, theorem: str, goal: str, proof: str):
        """Lean's own judge: same statement, only the three axioms, and a full kernel check."""
        project = self.folder / f"{theorem}.project"
        project.mkdir()
        (project / "comparator.json").write_text(json.dumps({
            "challenge_module": goal, "solution_module": proof, "theorem_names": [theorem],
            "permitted_axioms": AXIOMS}))
        # It looks for `which`, often a link into /etc, which is not mounted. Its own sandbox is off
        # because it already runs inside ours.
        which = Path(shutil.which("which")).resolve()
        self.run(f"{theorem}-comparator",
                 ["env", "--chdir=/project", "PATH=/tools:/lean/bin:/usr/bin", "lake", "comparator",
                  "--inadvisably-no-sandbox", "--challenge-from-export=/goal.ndjson",
                  "--solution-from-export=/proof.ndjson"],
                 {project: "/project", which: "/tools/which", self.folder / f"{goal}.ndjson": "/goal.ndjson",
                  self.folder / f"{proof}.ndjson": "/proof.ndjson"}, rejects={1})


def goal_text(theorem: str, decls) -> str:
    return f"theorem {theorem} : {' → '.join(decls)}"


def check_statement(job: Job, module: str, decl: str, use_filter: bool):
    if use_filter:
        job.filter(module)
    # Without this option Lean quietly turns a misspelt name in a signature into a variable.
    job.compile(module, options=["-D", "autoImplicit=false"])
    job.export(module, [decl])


def check_proof(job: Job, theorem: str, statements: dict[str, str]) -> dict:
    """`statements` maps module to declaration, in the order of the implication."""
    modules, goal, proof = sorted(statements), f"Goal_{theorem}", f"Proof_{theorem}"
    imports = "".join(f"import {m}\n" for m in modules)
    job.write(f"{goal}.lean", f"{imports}{goal_text(theorem, statements.values())} := sorry\n")
    job.compile(goal, modules)
    job.compile(proof, modules)
    job.export(goal, [theorem, *PRIMITIVES], modules)
    job.export(proof, [theorem, *PRIMITIVES], modules)
    uses = job.compare(theorem, goal, proof, statements)["uses_hypothesis"]
    job.comparator(theorem, goal, proof)
    verdict = {"result": ACCEPTED, "step": None, "reason": None}
    if len(statements) == 2:
        verdict |= {"uses_hypothesis": uses, "needs_human": uses is not True}
    return verdict


def relation(ab: str, ba: str) -> str:
    if {ab, ba} & {LIMIT, INFRA}:
        return "undetermined"
    return {(True, True): "both", (True, False): "a_to_b", (False, True): "b_to_a",
            (False, False): "none_proved"}[ab == ACCEPTED, ba == ACCEPTED]


def check(mode: str, statements: dict[str, tuple[Path, str]], proofs: dict[str, Path | None], out: Path, *,
          packages: Path | None, seconds: int = 600, memory: str = "8G", keep: bool = False,
          use_filter: bool = True) -> tuple[dict, int]:
    """Run one check and write its report. `use_filter=False` exists only for the tests."""
    decls = {module: decl for module, (_, decl) in statements.items()}
    for decl in decls.values():
        if not NAME.fullmatch(decl):
            raise Usage(f"not a plain Lean name: {decl!r}")
    if len(set(decls.values())) != len(decls):
        raise Usage("the two statements need different names")
    if not any(proofs.values()):
        raise Usage("no proof was given")
    if out.suffix != ".json" or out.is_dir():  # inputs end in .lean, so --out can never replace one
        raise Usage(f"--out must name a .json file: {out}")
    sources = {module: read_source(path) for module, (path, _) in statements.items()}
    sources |= {f"Proof_{theorem}": read_source(path) for theorem, path in proofs.items() if path}

    out = out.absolute()
    out.unlink(missing_ok=True)  # never leave an old verdict behind if this run dies
    logs = out.with_name(out.name + ".logs")
    if logs.exists():  # nor its logs
        shutil.rmtree(logs)
    logs.mkdir(parents=True)
    folder = Path(tempfile.mkdtemp(prefix="fah-check-"))
    job = Job(folder, logs, packages and packages.absolute(), seconds, memory)
    order = {theorem: dict(reversed(decls.items())) if theorem == "goal_ba" else decls for theorem in proofs}
    results = {theorem: {"result": NOT_SUBMITTED, "step": None, "reason": None} for theorem in proofs}
    submitted = [theorem for theorem, path in proofs.items() if path]
    try:
        for module, data in sources.items():
            job.write(f"{module}.lean", data)
        try:
            job.setup()
            for module, decl in decls.items():
                check_statement(job, module, decl, use_filter)
        except Stop as stop:
            results |= {theorem: stop.verdict for theorem in submitted}
        else:
            for theorem in submitted:
                try:
                    results[theorem] = check_proof(job, theorem, order[theorem])
                except Stop as stop:
                    results[theorem] = stop.verdict
    except Exception as error:  # a bug or a full disk is never a verdict on the submission
        failed = {"result": INFRA, "step": "checker", "reason": f"{type(error).__name__}: {error}"}
        results |= {theorem: failed for theorem in submitted}
    finally:
        if not keep:
            shutil.rmtree(folder)

    report = {
        "mode": mode,
        "inputs": {name: {"sha256": hashlib.sha256(data).hexdigest()} for name, data in sources.items()},
        "lean": job.lean, "mathlib": job.mathlib,  # as found; null if setup did not get that far
        "limits": {"seconds_per_step": seconds, "memory": memory},
        "results": {t: {"goal": goal_text(t, order[t].values()), **results[t]} for t in proofs},
    }
    if mode == "relate":
        report["relation"] = relation(results["goal_ab"]["result"], results["goal_ba"]["result"])
    report["steps"] = job.steps
    if keep:
        report["job_folder"] = str(folder)
    out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    found = {results[theorem]["result"] for theorem in submitted}
    return report, next(code for result, code in EXIT.items() if result in found)


def parse(argv):
    parser = argparse.ArgumentParser(description="Check Lean proofs that relate two statements, or that prove one.")
    shared = argparse.ArgumentParser(add_help=False)
    shared.add_argument("--out", type=Path, required=True, help="report file, ending in .json; logs go in a folder beside it")
    shared.add_argument("--packages", type=Path, default=os.environ.get("FAH_PACKAGES"), help="default: FAH_PACKAGES")
    shared.add_argument("--seconds", type=int, default=600, help="time limit for each step")
    shared.add_argument("--memory", default="8G", help="memory limit for each step")
    shared.add_argument("--keep", action="store_true", help="keep the job folder")
    modes = parser.add_subparsers(dest="mode", required=True)
    relate = modes.add_parser("relate", parents=[shared], help="A implies B, B implies A, or both")
    for flag, kind in (("--a", Path), ("--a-decl", str), ("--b", Path), ("--b-decl", str)):
        relate.add_argument(flag, type=kind, required=True)
    relate.add_argument("--ab", type=Path, help="proof of goal_ab : A → B")
    relate.add_argument("--ba", type=Path, help="proof of goal_ba : B → A")
    prove = modes.add_parser("prove", parents=[shared], help="one statement")
    prove.add_argument("--statement", type=Path, required=True)
    prove.add_argument("--decl", required=True)
    prove.add_argument("--proof", type=Path, required=True, help="proof of goal : the statement")
    args = parser.parse_args(argv)
    if args.seconds < 1 or not re.fullmatch(r"[1-9]\d*[KMGT]?", args.memory):
        parser.error("--seconds needs a positive number, --memory a size such as 8G")
    return args


def main(argv=None) -> int:
    args = parse(argv)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(128 + signal.SIGTERM))  # so clean-up still runs
    if args.mode == "relate":
        statements = {"A": (args.a, args.a_decl), "B": (args.b, args.b_decl)}
        proofs = {"goal_ab": args.ab, "goal_ba": args.ba}
    else:
        statements, proofs = {"A": (args.statement, args.decl)}, {"goal": args.proof}
    try:
        report, code = check(args.mode, statements, proofs, args.out, packages=args.packages and Path(args.packages),
                             seconds=args.seconds, memory=args.memory, keep=args.keep)
    except Usage as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    except OSError as error:  # for example, a report path that cannot be written
        print(f"error: {error}", file=sys.stderr)
        return EXIT[INFRA]
    for result in report["results"].values():
        why = f" ({result['step']}: {result['reason']})" if result["reason"] else ""
        print(f"{result['goal']}: {result['result']}{why}")
        if result.get("needs_human"):
            print("  a person must read this proof: it does not visibly use its hypothesis")
    if "relation" in report:
        print(f"relation: {report['relation']}")
    print(f"report: {args.out}")
    return code


if __name__ == "__main__":
    sys.exit(main())
