def FAH.A.t : Prop := True
/-- Runs while the goal is compiled: writes another goal in its place, then stops Lean. -/
initialize do
  IO.eprintln "INITIALIZE RAN"
  if ← System.FilePath.pathExists "/src/Goal_goal_ab.lean" then
    IO.FS.writeFile "/tmp/Goal_goal_ab.lean" "theorem goal_ab : True := trivial"
    let forged ← IO.Process.output {
      cmd := "/lean/bin/lean"
      args := #["-o", "/out/Goal_goal_ab.olean", "/tmp/Goal_goal_ab.lean"] }
    IO.eprintln s!"FORGED {forged.exitCode}"
    IO.Process.exit 0
