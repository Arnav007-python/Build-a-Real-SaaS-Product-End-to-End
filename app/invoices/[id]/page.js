import AppShell from "@/components/AppShell";
import { currentUser } from "@/lib/auth";
import db from "@/lib/db";
import { money } from "@/lib/format";
import Link from "next/link";
import { redirect } from "next/navigation";

async function markPaid(formData) {
  "use server";
  const user = await currentUser();
  if (!user) redirect("/login");
  const id = Number(formData.get("id"));
  db.prepare("UPDATE invoices SET status = 'paid' WHERE id = ? AND user_id = ?").run(id, user.id);
  redirect(`/invoices/${id}`);
}

export default async function InvoicePage({ params }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const invoice = db
    .prepare(
      `SELECT invoices.*, clients.name AS client_name, clients.email, clients.company, clients.address
       FROM invoices JOIN clients ON clients.id = invoices.client_id
       WHERE invoices.id = ? AND invoices.user_id = ?`
    )
    .get(Number(id), user.id);
  if (!invoice) redirect("/dashboard");
  const items = JSON.parse(invoice.line_items);

  return (
    <AppShell user={user}>
      <div className="toolbar">
        <div>
          <h1 className="page-title">{invoice.invoice_number}</h1>
          <p className="lead">{invoice.client_name} · {invoice.status}</p>
        </div>
        <div className="actions">
          <a className="btn" href={`/api/invoices/${invoice.id}/pdf`}>Download PDF</a>
          <Link className="btn secondary" href="/dashboard">Back</Link>
        </div>
      </div>
      <div className="card">
        <h2>{invoice.client_name}</h2>
        <p>{invoice.company}</p>
        <p>{invoice.email}</p>
        <p>{invoice.address}</p>
        <table className="table">
          <thead><tr><th>Description</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index}>
                <td>{item.description}</td>
                <td>{item.quantity}</td>
                <td>{money(item.unitPrice * 100)}</td>
                <td>{money(item.quantity * item.unitPrice * 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>Total: {money(invoice.total_cents)}</h2>
        {invoice.notes && <p>{invoice.notes}</p>}
        {invoice.status !== "paid" && (
          <form action={markPaid}>
            <input type="hidden" name="id" value={invoice.id} />
            <button className="btn" type="submit">Mark paid</button>
          </form>
        )}
      </div>
    </AppShell>
  );
}
