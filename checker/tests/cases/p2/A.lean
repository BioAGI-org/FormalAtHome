import Mathlib
namespace FAH.A
/-- "Every group of order p² is abelian." -/
def theorem_1_2 : Prop :=
  ∀ (G : Type) [Group G] [Fintype G] (p : ℕ),
    p.Prime → Fintype.card G = p ^ 2 → ∀ a b : G, a * b = b * a
end FAH.A
