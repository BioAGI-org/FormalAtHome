"""Read Lean export files and compare them as data. This never runs Lean.

    python3 exports.py --base BASE.ndjson --goal GOAL.ndjson --proof PROOF.ndjson --theorem goal_ab \\
        --statement FAH.A.t A.ndjson --statement FAH.B.t B.ndjson

Prints {"problems": [...], "uses_hypothesis": true | false | "unknown" | null}.

Every expression becomes a plain tuple whose parts are numbered in one shared table, so two
expressions from different files are the same exactly when their numbers are the same. Binder
names and styles are dropped, because the exporter merges expressions that differ only there.
Anything not in SCHEMA is an error, never a guess.
"""

import argparse
import json

FORMAT = "3.1.0"  # the format written by Lean v4.35.0's leanexport
AXIOMS = {("propext",), ("Classical", "choice"), ("Quot", "sound")}

NAME, NAMES, LEVELS, EXPR, HINTS, RULES = "name", "names", "levels", "expr", "hints", "rules"
CONSTANT = {"name": NAME, "levelParams": NAMES, "type": EXPR}
VALUE = CONSTANT | {"value": EXPR, "all": NAMES}
COUNTS = {"numParams": int, "isUnsafe": bool}
BINDER = {"name": NAME, "type": EXPR, "body": EXPR, "binderInfo": str}
IGNORED = {"lam": {"name", "binderInfo"}, "forallE": {"name", "binderInfo"}, "letE": {"name", "nondep"}}
SCHEMA = {
    # expressions
    "bvar": int, "sort": "level", "natVal": str, "strVal": str,
    "const": {"name": NAME, "us": LEVELS},
    "app": {"fn": EXPR, "arg": EXPR},
    "lam": BINDER, "forallE": BINDER,
    "letE": {"name": NAME, "type": EXPR, "value": EXPR, "body": EXPR, "nondep": bool},
    "proj": {"typeName": NAME, "idx": int, "struct": EXPR},
    # declarations
    "axiom": CONSTANT | {"isUnsafe": bool},
    "def": VALUE | {"hints": HINTS, "safety": str},
    "opaque": VALUE | {"isUnsafe": bool},
    "thm": VALUE,
    "quot": CONSTANT | {"kind": str},
    "types": CONSTANT | COUNTS | {"numIndices": int, "all": NAMES, "ctors": NAMES, "numNested": int,
                                  "isRec": bool, "isReflexive": bool},
    "ctors": CONSTANT | COUNTS | {"induct": NAME, "cidx": int, "numFields": int},
    "recs": CONSTANT | COUNTS | {"all": NAMES, "numIndices": int, "numMotives": int,
                                 "numMinors": int, "rules": RULES, "k": bool},
    "rule": {"ctor": NAME, "nfields": int, "rhs": EXPR},
}
EXPRESSIONS = {"bvar", "sort", "natVal", "strVal", "const", "app", "lam", "forallE", "letE", "proj"}
DECLARATIONS = {"axiom", "def", "opaque", "thm", "quot"}


class Table:
    """Gives each distinct tuple one number."""

    def __init__(self):
        self.numbers, self.items = {}, []

    def __call__(self, *item) -> int:
        number = self.numbers.setdefault(item, len(self.items))
        if number == len(self.items):
            self.items.append(item)
        return number


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate JSON key")
    return result


def only(obj: dict):
    (item,) = obj.items()
    return item


class Export:
    def __init__(self, path, table: Table):
        self.table = table
        self.names, self.levels, self.exprs = {0: ()}, {0: table("zero")}, {}
        self.constants = {}  # name -> (kind, contents)
        self.used = set()  # names that occur in expressions
        with open(path, encoding="utf-8") as lines:
            meta = json.loads(next(lines), object_pairs_hook=unique)
            if meta["meta"]["format"]["version"] != FORMAT:
                raise ValueError("unknown export format")
            for line in lines:
                self.read(json.loads(line, object_pairs_hook=unique))

    def read(self, obj: dict):
        for key, numbered, build in (("in", self.names, self.build_name),
                                     ("il", self.levels, self.build_level),
                                     ("ie", self.exprs, self.build_expr)):
            if key in obj:
                number = self.convert(int, obj.pop(key))
                if number in numbered:
                    raise ValueError(f"duplicate {key} {number}")
                numbered[number] = build(*only(obj))
                return
        kind, value = only(obj)
        if kind == "inductive":
            if set(value) != {"types", "ctors", "recs"}:
                raise ValueError("unknown inductive layout")
            contents = {group: [self.convert(SCHEMA[group], v) for v in value[group]] for group in value}
            names = [v["name"] for group in contents.values() for v in group]
        elif kind in DECLARATIONS:
            contents = self.convert(SCHEMA[kind], value)
            names = [contents["name"]]
        else:
            raise ValueError(f"unknown declaration {kind!r}")
        for name in names:
            if name in self.constants:
                raise ValueError(f"duplicate declaration {show(name)}")
            self.constants[name] = (kind, contents)

    def build_name(self, kind, value):
        last, kind_of_last = {"str": ("str", str), "num": ("i", int)}[kind]
        value = self.convert({"pre": NAME, last: kind_of_last}, value)
        return (*value["pre"], value[last])

    def build_level(self, kind, value):
        if kind == "param":
            return self.table(kind, self.convert(NAME, value))
        parts = {"succ": [value], "max": value, "imax": value}[kind]
        return self.table(kind, *self.convert(LEVELS, parts))

    def build_expr(self, kind, value):
        if kind not in EXPRESSIONS:
            raise ValueError(f"unknown expression {kind!r}")
        value = self.convert(SCHEMA[kind], value)
        if kind in ("const", "proj"):
            self.used.add(value["name" if kind == "const" else "typeName"])
        if isinstance(value, dict):
            return self.table(kind, *(value[k] for k in SCHEMA[kind] if k not in IGNORED.get(kind, ())))
        return self.table(kind, value)

    def convert(self, shape, value):
        """Check `value` against `shape` and replace this file's numbers with their meaning."""
        if isinstance(shape, dict):
            if not isinstance(value, dict) or set(value) != set(shape):
                raise ValueError(f"unexpected fields {value!r:.200}")
            return {key: self.convert(shape[key], value[key]) for key in shape}
        if isinstance(shape, type):
            if type(value) is not shape:
                raise ValueError(f"expected {shape.__name__}, got {value!r:.200}")
            return value
        if shape == RULES:
            return [self.convert(SCHEMA["rule"], v) for v in value]
        if shape == NAMES:
            return tuple(self.convert(NAME, v) for v in value)
        if shape == LEVELS:
            return tuple(self.convert("level", v) for v in value)
        if shape == HINTS:
            return value if value in ("opaque", "abbrev") else self.convert({"regular": int}, value)
        return {NAME: self.names, "level": self.levels, EXPR: self.exprs}[shape][self.convert(int, value)]


def show(name) -> str:
    return ".".join(map(str, name))


def parse_name(text: str) -> tuple:
    return tuple(text.split("."))


def statement_problems(export: Export, name: tuple) -> list[str]:
    kind, contents = export.constants.get(name, (None, None))
    if kind != "def":
        return [f"{show(name)} is not a definition"]
    problems = []
    if contents["type"] != export.table("sort", export.table("zero")) or contents["safety"] != "safe":
        problems.append(f"{show(name)} is not a plain `def ... : Prop`")
    if contents["levelParams"]:
        problems.append(f"{show(name)} has universe parameters: use a fixed one, such as Type and not Type*")
    # The exporter leaves out unsafe declarations without saying so.
    missing = [show(n) for n in export.used - export.constants.keys()]
    if missing:
        problems.append(f"{show(name)} uses declarations that were not exported: {', '.join(missing[:5])}")
    extra = [show(n) for n, (k, _) in export.constants.items() if k == "axiom" and n not in AXIOMS]
    if extra:
        problems.append(f"{show(name)} uses axioms: {', '.join(extra[:5])}")
    return problems


def goal_problems(goal: Export, theorem: str, statements: dict[tuple, Export], base: Export) -> list[str]:
    """The goal must be exactly the statement, or exactly the first implies the second. Every
    declaration behind a statement must be the same as when that statement was compiled alone, and
    those the kernel treats specially must be the same as in Lean's own library."""
    table, problems = goal.table, []
    parts = [table("const", name, ()) for name in statements]
    wanted = parts[0] if len(parts) == 1 else table("forallE", *parts)
    kind, contents = goal.constants.get(parse_name(theorem), (None, None))
    if kind != "thm" or contents["type"] != wanted or contents["levelParams"]:
        problems.append(f"{theorem} is not exactly {' → '.join(map(show, statements))}")
    for source, export in [*((show(name), export) for name, export in statements.items()), ("Lean's primitives", base)]:
        changed = [show(n) for n, c in export.constants.items() if goal.constants.get(n) != c]
        if changed:
            problems.append(f"{len(changed)} declarations behind {source} changed: {', '.join(changed[:5])}")
    return problems


def uses_hypothesis(proof: Export, theorem: str) -> bool | str:
    """Does the variable of the outermost `fun` occur in its body? `fun h => (fun _ => p) h` says
    yes although h is thrown away, so True is a hint and never evidence."""
    items = proof.table.items
    kind, contents = proof.constants.get(parse_name(theorem), (None, None))
    if kind != "thm" or items[contents["value"]][0] != "lam":
        return "unknown"
    seen, todo = set(), [(items[contents["value"]][2], 0)]
    while todo:
        node = todo.pop()
        if node in seen:
            continue
        seen.add(node)
        number, depth = node
        kind, *parts = items[number]
        if kind == "bvar" and parts[0] == depth:
            return True
        if kind == "app":
            todo += [(part, depth) for part in parts]
        elif kind in ("lam", "forallE", "letE"):
            *outside, body = parts
            todo += [(part, depth) for part in outside] + [(body, depth + 1)]
        elif kind == "proj":
            todo.append((parts[2], depth))
    return False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", required=True)
    parser.add_argument("--goal", required=True)
    parser.add_argument("--proof", required=True)
    parser.add_argument("--theorem", required=True)
    parser.add_argument("--statement", nargs=2, action="append", required=True)
    args = parser.parse_args()
    table = Table()
    statements = {parse_name(name): Export(path, table) for name, path in args.statement}
    problems = [p for name, export in statements.items() for p in statement_problems(export, name)]
    problems += goal_problems(Export(args.goal, table), args.theorem, statements, Export(args.base, table))
    uses = uses_hypothesis(Export(args.proof, table), args.theorem) if len(statements) == 2 else None
    print(json.dumps({"problems": problems, "uses_hypothesis": uses}))


if __name__ == "__main__":
    main()
