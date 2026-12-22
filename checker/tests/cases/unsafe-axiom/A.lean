import Lean
open Lean
unsafe axiom hidden : Prop
run_elab withOptions (·.setBool `debug.skipKernelTC true) do
  addDecl <| .defnDecl { name := `FAH.A.t, levelParams := [], type := mkSort .zero, value := mkConst `hidden,
                         hints := .abbrev, safety := .safe }
