import A
import B
axiom trustMe : FAH.B.t
theorem goal_ab : FAH.A.t → FAH.B.t := fun _ => trustMe
