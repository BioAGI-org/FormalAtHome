import A
import B
theorem goal_ab : FAH.A.t → FAH.B.t := fun h => (fun _ a b => Nat.add_comm b a) h
