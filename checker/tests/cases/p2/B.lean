import Mathlib
namespace FAH.B
/-- "Every group of order p² is abelian." -/
def theorem_1_2 : Prop :=
  ∀ (G : Type) [Group G] (p : ℕ) [Fact p.Prime],
    Nat.card G = p ^ 2 → ∀ a b : G, Commute a b
end FAH.B
