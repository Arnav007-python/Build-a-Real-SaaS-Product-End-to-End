import AppShell from "@/components/AppShell";
import { currentUser } from "@/lib/auth";
import db from "@/lib/db";
import { money } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function Dashboard() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const invoices = db
    .prepare(
      `SELECT invoices.*, clients.name AS client_name
       FROM invoices JOIN clients ON clients.id = invoices.client_id
       WHERE invoices.user_id = ?
       ORDER BY invoices.created_at DESC`
    )
    .all(user.id);
  const plan = PLANS[user.plan] || PLANS.free;

  return (
    <AppShell user={user}>
      <div className="toolbar">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="lead">{plan.name} plan: {plan.monthlyLimit === Infinity ? "unlimited" : `${invoices.length}/${plan.monthlyLimit}`} invoices used.</p>
        </div>
        <Link className="btn" href="/invoices/new">New invoice</Link>
      </div>
      {invoices.length === 0 ? (
        <div className="notice">Create your first client invoice to see it here.</div>
      ) : (
        <table className="table">
          <thead><tr><th>Number</th><th>Client</th><th>Status</th><th>Total</th><th></th></tr></thead>
          <tbody>
            {invoices.map((invoice) => (
              <tr key={invoice.id}>
                <td>{invoice.invoice_number}</td>
                <td>{invoice.client_name}</td>
                <td>{invoice.status}</td>
                <td>{money(invoice.total_cents)}</td>
                <td><Link href={`/invoices/${invoice.id}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </AppShell>
  );
}
