import AppShell from "@/components/AppShell";
import { currentUser } from "@/lib/auth";
import db from "@/lib/db";
import { invoiceTotal } from "@/lib/format";
import { canCreateInvoice } from "@/lib/plans";
import Link from "next/link";
import { redirect } from "next/navigation";

async function createInvoice(formData) {
  "use server";
  const user = await currentUser();
  if (!user) redirect("/login");

  const count = db.prepare("SELECT COUNT(*) AS count FROM invoices WHERE user_id = ?").get(user.id).count;
  if (!canCreateInvoice(user, count)) redirect("/pricing?limit=1");

  const clientName = String(formData.get("clientName") || "").trim();
  const clientEmail = String(formData.get("clientEmail") || "").trim();
  const company = String(formData.get("company") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const dueDate = String(formData.get("dueDate") || "").trim();
  const notes = String(formData.get("notes") || "").trim();

  const descriptions = formData.getAll("description").map(String);
  const quantities = formData.getAll("quantity").map(Number);
  const unitPrices = formData.getAll("unitPrice").map(Number);
  const items = descriptions
    .map((description, index) => ({
      description: description.trim(),
      quantity: quantities[index] || 0,
      unitPrice: unitPrices[index] || 0
    }))
    .filter((item) => item.description && item.quantity > 0);

  if (!clientName || items.length === 0) redirect("/invoices/new?error=Add+a+client+and+at+least+one+line+item");

  const client = db
    .prepare("INSERT INTO clients (user_id, name, email, company, address) VALUES (?, ?, ?, ?, ?)")
    .run(user.id, clientName, clientEmail, company, address);
  const invoiceNumber = `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  const invoice = db
    .prepare(
      `INSERT INTO invoices (user_id, client_id, invoice_number, due_date, notes, line_items, total_cents)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(user.id, client.lastInsertRowid, invoiceNumber, dueDate, notes, JSON.stringify(items), invoiceTotal(items));

  redirect(`/invoices/${invoice.lastInsertRowid}`);
}

export default async function NewInvoice({ searchParams }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const params = await searchParams;

  return (
    <AppShell user={user}>
      <h1 className="page-title">New invoice</h1>
      {params?.error && <div className="error">{params.error}</div>}
      <form className="form" action={createInvoice}>
        <label>Client name<input required name="clientName" /></label>
        <label>Client email<input type="email" name="clientEmail" /></label>
        <label>Company<input name="company" /></label>
        <label>Billing address<textarea name="address" rows="3" /></label>
        <label>Due date<input type="date" name="dueDate" /></label>
        <div className="line-items">
          <strong>Line items</strong>
          {[0, 1, 2].map((i) => (
            <div className="line-item" key={i}>
              <input name="description" placeholder="Description" required={i === 0} />
              <input name="quantity" type="number" min="0" step="0.01" placeholder="Qty" defaultValue={i === 0 ? "1" : ""} required={i === 0} />
              <input name="unitPrice" type="number" min="0" step="0.01" placeholder="Unit price" required={i === 0} />
            </div>
          ))}
        </div>
        <label>Notes<textarea name="notes" rows="3" /></label>
        <div className="actions">
          <button className="btn" type="submit">Create invoice</button>
          <Link className="btn secondary" href="/dashboard">Cancel</Link>
        </div>
      </form>
    </AppShell>
  );
}
