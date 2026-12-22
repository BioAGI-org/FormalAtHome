import A
import B
#eval show IO Unit from do
  let mut hog := #[]
  for i in [0:4000] do
    hog := hog.push (ByteArray.mk (.replicate 1000000 i.toUInt8))
  IO.println s!"{hog.size}"
theorem goal_ab : FAH.A.t → FAH.B.t := fun h a b => h b a
