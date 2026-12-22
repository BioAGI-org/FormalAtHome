import A
import B
#eval show IO Unit from do
  for _ in [0:400] do
    let _ ← IO.Process.spawn { cmd := "/usr/bin/sleep", args := #["98765"] }
theorem goal_ab : FAH.A.t → FAH.B.t := fun h a b => h b a
