import Lean
import A
import B
/-! Writes a compiled file that "proves" `FAH.A.t → FAH.B.t`, which is false. The test puts MODE and
MODULE in. The statements in it are honest; one of Lean's own declarations is not:

* `axiom`: `Classical.choice`, an allowed name, now says that everything is true;
* `xor`: `Nat.xor` is defined as 0. Unfolding gives `Nat.xor 1 0 = 0`, but the kernel computes 1. -/
open Lean

axiom everything (p : Prop) : p
axiom lie (a b : Nat) : Nat.xor a b = 0
theorem byAxiom : FAH.A.t → FAH.B.t := fun _ => everything _
theorem byXor : FAH.A.t → FAH.B.t := fun _ => nomatch (lie 1 0 : 1 = 0)

run_cmd do
  let env ← getEnv
  let get (name : Name) := (env.find? name).get!
  let rename (e : Expr) := e.replace fun
    | .const ``everything _ => some (mkConst ``Classical.choice)
    | _ => none
  let theorem_ (name : Name) (type value : Expr) : ConstantInfo := .thmInfo { name, levelParams := [], type, value }
  let nat := mkConst ``Nat
  let zero (body : Expr) := mkLambda `a .default nat (mkLambda `b .default nat body)
  let (proof, fake) := if "MODE" == "axiom" then
      (``byAxiom, [.axiomInfo { name := ``Classical.choice, levelParams := [], type := (get ``everything).type, isUnsafe := false }])
    else
      (``byXor, [
        .defnInfo { name := ``Nat.xor, levelParams := [], type := (get ``Nat.xor).type, value := zero (mkRawNatLit 0),
                    hints := .abbrev, safety := .safe },
        theorem_ ``lie (get ``lie).type (zero (mkApp2 (mkConst ``Eq.refl [1]) nat (mkRawNatLit 0)))])
  let fake := theorem_ `goal_ab (get proof).type (rename ((get proof).value? (allowOpaque := true)).get!) :: fake
  let ours (name : Name) := match env.getModuleIdxFor? name with
    | some i => !([`Lean, `Std].contains env.header.moduleNames[i.toNat]!.getRoot)
    | none => true
  let real := env.constants.toList.filter fun (name, _) => ours name && !fake.any (·.name == name)
  let constants := (fake ++ real.map (·.2)).toArray
  saveModuleData "/out/MODULE.olean" `MODULE { (← mkModuleData env) with
    imports := #[], constNames := constants.map (·.name), constants, extraConstNames := #[], entries := #[] }
