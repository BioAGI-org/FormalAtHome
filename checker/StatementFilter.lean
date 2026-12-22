import Lean
/-!
Reads a statement file with Lean's parser. Refuses anything not listed below, and characters and names
that could make the file read differently to a person than to Lean. It parses only: nothing in the
file is elaborated, so nothing in it can run.

    lean --run StatementFilter.lean FILE     exit 0 = passed, 10 = refused

A kind is the parser's name for a construct. If an honest statement is refused, read the kind it
prints and add it here only if it cannot run code, change syntax or hide meaning.
-/
open Lean Parser Elab

/-- Commands and the pieces of a `def`. There is no `open`, so names are written in full. -/
def commandKinds : List Name := [
  ``Command.declaration, ``Command.namespace, ``Command.end, ``Command.eoi, ``Command.moduleDoc,
  ``Command.declModifiers, ``Command.docComment, ``Command.noncomputable, ``Command.definition,
  ``Command.declId, ``Command.optDeclSig, ``Command.declValSimple, ``Termination.suffix,
  ``Command.commentBody, ``Command.versoCommentBody]

/-- Terms from Lean itself. `sorry`, `by`, `open ... in`, `include_str` and quotations are absent. -/
def termKinds : List Name := [
  nullKind, groupKind, choiceKind, identKind, numLitKind, scientificLitKind, hygieneInfoKind,
  ``Term.typeSpec, ``Term.prop, ``Term.type, ``Term.sort, ``Term.app, ``Term.paren,
  ``Term.typeAscription, ``Term.tuple, ``Term.anonymousCtor, ``Term.hole, ``Term.cdot,
  ``Term.namedArgument, ``Term.explicit, ``Term.explicitUniv, ``Term.proj, ``Term.fun,
  ``Term.basicFun, ``Term.forall, ``Term.depArrow, ``Term.arrow, ``Term.explicitBinder,
  ``Term.implicitBinder, ``Term.strictImplicitBinder, ``Term.instBinder,
  fieldIdxKind, ``Term.hygienicLParen, ``Term.optEllipsis, ``Term.structInst,
  ``Term.structInstField, ``Term.structInstFields, ``Term.structInstLVal,
  ``Term.let, ``Term.letConfig, ``Term.letDecl, ``Term.letId, ``Term.letIdDecl,
  ``Parser.Level.hole, ``Parser.Level.paren, ``Parser.Level.max, ``Parser.Level.imax, ``Parser.Level.addLit,
  ``Lean.explicitBinders, ``Lean.unbracketedExplicitBinders, ``Lean.bracketedExplicitBinders,
  ``Lean.binderIdent, ``«term∃_,_», ``termIfThenElse, ``termDepIfThenElse,
  ``«term_∧_», ``«term_∨_», ``«term¬_», ``«term_↔_», ``«term_=_», ``«term_≠_»,
  ``«term_<_», ``«term_≤_», ``«term_>_», ``«term_≥_», ``«term_<=_», ``«term_>=_», ``«term_∣_»,
  ``«term_+_», ``«term_-_», ``«term_*_», ``«term_/_», ``«term_%_», ``«term_^_», ``«term-_»,
  ``«term_⁻¹», ``«term_•_», ``«term_∘_», ``«term_×_», ``«term_∈_», ``«term_∉_», ``«term_⊆_»,
  ``«term_⊂_», ``«term_∪_», ``«term_∩_», ``«term_\_», ``«term∅», ``«term{}», ``«term{_}»,
  ``«term{_:_//_}», ``«term[_]», ``«term_::_», ``«term_++_»]

/-- Mathlib notation. Lean cannot check these names here, since this file does not import Mathlib. -/
def mathlibKinds : List Name := [
  `Batteries.ExtendedBinder.extBinder, `Batteries.ExtendedBinder.extBinderCollection,
  `Batteries.ExtendedBinder.extBinderParenthesized, `Batteries.ExtendedBinder.extBinders,
  `Batteries.ExtendedBinder.«term∀ᵉ_,_», `BigOperators.bigOpBinder, `BigOperators.bigOpBinders,
  `BigOperators.bigprod, `BigOperators.bigsum, `Int.«term⌈_⌉», `Int.«term⌊_⌋»,
  `Lean.«binderPred>_», `Lean.«binderPred∈_», `Lean.«binderPred≥_», `Lean.Elab.Term.«termType*»,
  `Lean.«term∀__,_», `Mathlib.Meta.setBuilder, `Mathlib.Meta.SetNotationForOrder.subsetStx',
  `Mathlib.Notation.«term∃!_,_», `Matrix.matrixNotation, `Matrix.vecNotation,
  `MeasureTheory.«term∫_,_», `Set.«term⋂_,_», `Set.«term⋃_,_», `Set.term_''_, `Set.«term_⁻¹'_»,
  `«term_→*_», `«term_→+*_», `«term_≃*_», `«term_≃_», `«term|___|», `«term‖_‖», `«term∑'_,_»,
  `«term⊤», `«term⊥», `«term⨆_,_», `termℂ, `«term_ᶜ», `«term∫_In_.._,_», `«term_→L[_]_»,
  `«term_→ₗ[_]_», `«term_≡_[MOD_]», `«termℕ∞», `termℕ, `termℚ, `termℝ, `«termS(_,_)», `termℤ,
  `«term_≡_[ZMOD_]»,
  -- binders such as `∃ x ∈ s`, and sets
  `Lean.«term∃__,_», `Batteries.ExtendedBinder.«term∃ᵉ_,_», `Mathlib.Notation.«term∃!__,_», `Lean.«binderPred<_», `Lean.«binderPred≤_»,
  `Lean.«binderPred≠_», `Lean.«binderPred∉_», `Mathlib.Meta.SetNotationForOrder.«binderPred⊆_»,
  `Mathlib.Meta.SetNotationForOrder.«binderPred⊂_», `Mathlib.Meta.SetNotationForOrder.«binderPred⊇_»,
  `Mathlib.Meta.SetNotationForOrder.ssubsetStx', `Mathlib.Meta.SetNotationForOrder.supsetStx',
  `Mathlib.Meta.SetNotationForOrder.ssupsetStx', `Mathlib.Meta.«term{_|_}»,
  `Mathlib.Meta.macroPattSetBuilder, `«term_×ˢ_», `Set.«term⋃₀_», `PSet.«term⋃₀_», `Set.«term⋂₀_»,
  -- sums, products and lattices
  `BigOperators.bigOpBinderCollection, `BigOperators.bigOpBinderParenthesized, `BigOperators.BigOpWith,
  `«term∏'_,_», `«term∑ᶠ_,_», `«term∏ᶠ_,_», `«term⨅_,_», `«term_⊓_», `«term_⊔_»,
  -- algebra and maps
  `«term_⧸_», `«term_ˣ», `«term_→₀_», `«term_→+_», `«term_≃+_», `«term_≃+*_», `«term_≃ₗ[_]_», `«term_→ₐ[_]_»,
  `«term_≃ₐ[_]_», `Function.«term_↪_», `«term_→o_», `«term_↪o_», `«term_≃o_», `«term_≃ₜ_», `«termC(_,_)»,
  `«term_≃L[_]_», `«term_→ₗᵢ[_]_», `«term_≃ₗᵢ[_]_», `«term_⟶_», `CategoryTheory.«term_≅_»,
  `coeNotation, `coeFunNotation,
  -- analysis
  `Real.«term√_», `Nat.«term⌊_⌋₊», `Nat.«term⌈_⌉₊», `«term‖_‖₊», `«term‖_‖ₑ», `PiLp.vecNotation,
  `Mathlib.Tactic.subscript, `Mathlib.Tactic.subscriptTerm,
  `Filter.«term∀ᶠ_In_,_», `Filter.«term∃ᶠ_In_,_», `Filter.eventuallyEqStx, `Filter.eventuallyLEStx,
  `Asymptotics.«term_=O[_]_», `Asymptotics.«term_=o[_]_», `MeasureTheory.«term∀ᵐ_,_»,
  `MeasureTheory.«term∀ᵐ_∂_,_», `MeasureTheory.«term_=ᵐ[_]_», `MeasureTheory.«term∫_,_∂_»,
  `MeasureTheory.«term∫_In_,_», `MeasureTheory.«term∫_In_,_∂_», `MeasureTheory.«term∫⁻_,_»,
  `MeasureTheory.«term∫⁻_,_∂_», `MeasureTheory.«term∫⁻_In_,_», `MeasureTheory.«term∫⁻_In_,_∂_»,
  `«term∫_In_.._,_∂_»]

def allowed : NameSet :=
  (commandKinds ++ termKinds ++ mathlibKinds).foldl (·.insert ·) {}

def code (c : Char) : String := s!"U+{String.ofList (Nat.toDigits 16 c.toNat) |>.toUpper}"

def inRanges (ranges : List (Nat × Nat)) (c : Char) : Bool :=
  ranges.any fun (first, last) => first ≤ c.toNat && c.toNat ≤ last

/-- Characters that can hide, reorder or break up text on a reader's screen: control characters,
zero-width characters, direction marks, line separators, and right-to-left scripts. -/
def misleading : Char → Bool := inRanges [
  (0x00, 0x09), (0x0B, 0x1F), (0x7F, 0x9F), (0xAD, 0xAD), (0x034F, 0x034F), (0x0590, 0x08FF), (0x180B, 0x180F),
  (0x200B, 0x200F), (0x2028, 0x202E), (0x2060, 0x206F), (0xFB1D, 0xFDFF), (0xFE00, 0xFE0F), (0xFE70, 0xFEFF),
  (0xFFF0, 0xFFFB), (0x10800, 0x10FFF), (0x1BCA0, 0x1BCA3), (0x1D173, 0x1D17A), (0x1E800, 0x1EFFF),
  (0xE0000, 0xE0FFF)]

/-- What a name may be made of. Lean allows more, such as Greek capital Nu, which looks like `N`. -/
def nameCharacter (c : Char) : Bool :=
  c.isAlphanum || "_.'!?αβγδεζηθικμξπρστφχψωΓΔΘΛΞΦΨΩℓ𝕜".contains c
    || inRanges [(0x1D62, 0x1D6A), (0x2080, 0x2089), (0x2090, 0x209C), (0x2C7C, 0x2C7C)] c  -- subscripts

partial def problems (stx : Syntax) (found : Array String := #[]) : Array String :=
  match stx with
  | .node _ kind args =>
    let found := if allowed.contains kind then found else found.push s!"not allowed: {kind}"
    args.foldl (fun found arg => problems arg found) found
  | .ident _ raw _ _ =>
    match raw.toString.toList.find? (!nameCharacter ·) with
    | some c => found.push s!"character {code c} is not allowed in a name: {raw}"
    | none => found
  | _ => found

/-- Follows `namespace` and `end`, and checks each new name. Every namespace and definition must be
under `FAH`: entering another one, which `def Real.f` also does, switches on notation and short names
that a parse-only reading would miss. A definition may not hide a name that already exists:
inside `FAH.A`, a `def Nat.Prime` would change what `Nat.Prime` means. -/
def nameProblems (env : Environment) (inside : Name) (stx : Syntax) : Name × Array String := Id.run do
  if stx.isOfKind ``Command.namespace then
    let name := stx[1].getId
    return (inside ++ name, if name.getRoot == `FAH then #[] else #[s!"namespace must start with FAH: {name}"])
  if stx.isOfKind ``Command.end then
    return ((List.range stx[1][0].getId.getNumParts).foldl (fun name _ => name.getPrefix) inside, #[])
  let some id := stx.find? (·.isOfKind ``Command.declId) | return (inside, #[])
  let name := id[0].getId
  let full := inside ++ name
  if name.getRoot == `_root_ || full.getRoot != `FAH then
    return (inside, #[s!"the full name of a definition must start with FAH: {name}"])
  let mut found := #[]
  for i in [1:full.getNumParts] do
    let short := full.components.drop i |>.foldl (· ++ ·) .anonymous
    if (ResolveName.resolveGlobalName env {} .anonymous [] short).any (·.2.isEmpty) then
      found := found.push s!"{full} hides the existing name {short}"
  return (inside, found)

unsafe def main (args : List String) : IO UInt32 := do
  let [path] := args | throw <| IO.userError "usage: StatementFilter.lean FILE"
  let some text := String.fromUTF8? (← IO.FS.readBinFile path)
    | IO.println "the file is not UTF-8 text"; return 10
  let text := text.crlfToLf
  if let some c := text.toList.find? misleading then
    IO.println s!"character {code c} is not allowed anywhere"
    return 10
  let input := mkInputContext text path
  let (header, state, messages) ← parseHeader input
  let header : HeaderSyntax := header
  let named := header.imports (includeInit := false)
  unless named.isEmpty || (named.size == 1 && named.all fun i =>
      i.module == `Mathlib && !i.importAll && !i.isMeta) do
    IO.println "the only import allowed is `import Mathlib`"
    return 10
  if header.isModule || !header.raw[1].isNone then
    IO.println "`module` and `prelude` are not allowed"
    return 10
  enableInitializersExecution
  initSearchPath (← findSysroot)
  let env ← importModules (loadExts := true) header.imports {}
  let mut (state, messages, found, inside) := (state, messages, #[], Name.anonymous)
  repeat
    let (command, state', messages') := parseCommand input { env, options := {} } state messages
    (state, messages) := (state', messages')
    let (inside', named) := nameProblems env inside command
    inside := inside'
    found := problems command (found ++ named)
    if isTerminalCommand command then break
  for message in messages.toList do found := found.push (← message.toString)
  for problem in found do IO.println problem
  return if found.isEmpty then 0 else 10
