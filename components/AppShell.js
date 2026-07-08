import { destroySession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

async function logout() {
  "use server";
  await destroySession();
  redirect("/");
}

export default function AppShell({ user, children }) {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard">
          <span className="mark">IF</span>
          <span>InvoiceFlow</span>
        </Link>
        <nav>
          <Link href="/dashboard">Invoices</Link>
          <Link href="/invoices/new">New invoice</Link>
          <Link href="/pricing">Upgrade</Link>
          <Link href="/billing">Billing</Link>
        </nav>
        <p style={{ color: "#b8c9c5", fontSize: 14, marginTop: 28 }}>
          Signed in as {user.email}
        </p>
        <form action={logout}>
          <button type="submit">Log out</button>
        </form>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
