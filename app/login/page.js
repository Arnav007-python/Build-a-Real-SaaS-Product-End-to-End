import { createSession, verifyPassword } from "@/lib/auth";
import db from "@/lib/db";
import Link from "next/link";
import { redirect } from "next/navigation";

async function login(formData) {
  "use server";
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    redirect("/login?error=Invalid+email+or+password");
  }
  await createSession(user.id);
  redirect("/dashboard");
}

export default async function Login({ searchParams }) {
  const params = await searchParams;
  return (
    <div className="section">
      <Link className="brand" href="/"><span className="mark">IF</span><span>InvoiceFlow</span></Link>
      <h1 className="page-title">Log in</h1>
      {params?.error && <div className="error">{params.error}</div>}
      <form className="form" action={login}>
        <label>Email<input required type="email" name="email" /></label>
        <label>Password<input required type="password" name="password" /></label>
        <button className="btn" type="submit">Log in</button>
      </form>
    </div>
  );
}
