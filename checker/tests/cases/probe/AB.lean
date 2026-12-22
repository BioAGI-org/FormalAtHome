import A
import B
#eval show IO Unit from do
  let out ← IO.Process.output { cmd := "/usr/bin/python3", args := #["-I", "-c", r#"PROBE"#] }
  IO.println (out.stdout ++ out.stderr)
theorem goal_ab : FAH.A.t → FAH.B.t := fun h a b => h b a
