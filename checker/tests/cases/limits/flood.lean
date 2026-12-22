import A
import B
#eval show IO Unit from do
  let out ← IO.FS.Handle.mk "/out/flood" .write
  while true do out.write (ByteArray.mk (.replicate 1000000 0))
theorem goal_ab : FAH.A.t → FAH.B.t := fun h a b => h b a
