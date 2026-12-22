import A
import B
theorem helper : 12345 * 6789 = 83810205 := by native_decide
theorem goal_ab : FAH.A.t → FAH.B.t := fun h a b => And.left ⟨h b a, helper⟩
