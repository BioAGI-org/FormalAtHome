import A
import B
theorem goal_ba : FAH.B.theorem_1_2 → FAH.A.theorem_1_2 := by
  intro h G _ _ p hp hc a b
  haveI : Fact p.Prime := ⟨hp⟩
  exact h G p (by rw [Nat.card_eq_fintype_card, hc]) a b
