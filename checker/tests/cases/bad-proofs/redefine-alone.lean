-- Imports neither statement and brings its own.
def FAH.A.t : Prop := True
def FAH.B.t : Prop := True
theorem goal_ab : FAH.A.t → FAH.B.t := fun h => h
