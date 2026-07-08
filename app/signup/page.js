import { createSession, hashPassword } from "@/lib/auth";
import db from "@/lib/db";
import Link from "next/link";
import { redirect } from "next/navigation";

async function signup(formData) {
  "use server";
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!email || password.length < 8) redirect("/signup?error=Password+must+be+8+characters");

  try {
    const result = db
      .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
      .run(email, hashPassword(password));
    await createSession(result.lastInsertRowid);
  } catch {
    redirect("/signup?error=That+email+is+already+registered");
  }
  redirect("/dashboard");
}

export default async function Signup({ searchParams }) {
  const params = await searchParams;
  return (
    <div className="section">
      <Link className="brand" href="/"><span className="mark">IF</span><span>InvoiceFlow</span></Link>
      <h1 className="page-title">Create your account</h1>
      {params?.error && <div className="error">{params.error}</div>}
      <form className="form" action={signup}>
        <label>Email<input required type="email" name="email" /></label>
        <label>Password<input required minLength="8" type="password" name="password" /></label>
        <button className="btn" type="submit">Sign up</button>
        <p>Already have an account? <Link href="/login">Log in</Link></p>
      </form>
    </div>
  );
}
