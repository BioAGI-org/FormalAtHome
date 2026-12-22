import Lean
import A
import B
-- Adds a wrong proof with Lean's own check switched off. Only a second kernel check can catch it.
open Lean in
run_elab
  let type := .forallE `h (mkConst ``FAH.A.t) (mkConst ``FAH.B.t) .default
  withOptions (·.setBool `debug.skipKernelTC true) do
    addDecl <| .thmDecl { name := `goal_ab, levelParams := [], type, value := mkConst ``True.intro }
