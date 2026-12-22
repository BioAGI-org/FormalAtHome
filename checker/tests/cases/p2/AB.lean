import A
import B
theorem goal_ab : FAH.A.theorem_1_2 → FAH.B.theorem_1_2 := by
  intro h G _ p hp hc a b
  have : Finite G := Nat.finite_of_card_ne_zero (by rw [hc]; exact pow_ne_zero _ hp.out.ne_zero)
  haveI := Fintype.ofFinite G
  exact h G p hp.out (by rw [← Nat.card_eq_fintype_card, hc]) a b
