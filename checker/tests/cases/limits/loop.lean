import A
import B
#eval show IO Unit from do
  let _ ← IO.Process.spawn { cmd := "/usr/bin/sleep", args := #["98765"] }
  while true do pure ()
theorem goal_ab : FAH.A.t → FAH.B.t := fun h a b => h b a
