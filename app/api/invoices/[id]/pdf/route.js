import { currentUser } from "@/lib/auth";
import db from "@/lib/db";
import { money } from "@/lib/format";
import PDFDocument from "pdfkit";

export async function GET(_request, { params }) {
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const invoice = db
    .prepare(
      `SELECT invoices.*, clients.name AS client_name, clients.email, clients.company, clients.address
       FROM invoices JOIN clients ON clients.id = invoices.client_id
       WHERE invoices.id = ? AND invoices.user_id = ?`
    )
    .get(Number(id), user.id);
  if (!invoice) return new Response("Not found", { status: 404 });

  const items = JSON.parse(invoice.line_items);
  const chunks = [];
  const doc = new PDFDocument({ margin: 50 });
  doc.on("data", (chunk) => chunks.push(chunk));
  const done = new Promise((resolve) => doc.on("end", resolve));

  doc.fontSize(26).text("InvoiceFlow", { align: "right" });
  doc.moveDown().fontSize(20).text(`Invoice ${invoice.invoice_number}`);
  doc.fontSize(11).fillColor("#5d6972").text(`Created ${invoice.created_at}`);
  if (invoice.due_date) doc.text(`Due ${invoice.due_date}`);
  doc.moveDown().fillColor("#192126").fontSize(14).text("Bill To", { underline: true });
  doc.fontSize(12).text(invoice.client_name);
  if (invoice.company) doc.text(invoice.company);
  if (invoice.email) doc.text(invoice.email);
  if (invoice.address) doc.text(invoice.address);
  doc.moveDown();

  doc.fontSize(12).text("Description", 50, doc.y, { continued: true });
  doc.text("Qty", 330, doc.y, { continued: true });
  doc.text("Unit", 390, doc.y, { continued: true });
  doc.text("Total", 470, doc.y);
  doc.moveTo(50, doc.y + 6).lineTo(545, doc.y + 6).stroke("#d9e2e7");
  doc.moveDown();
  items.forEach((item) => {
    const y = doc.y;
    doc.text(item.description, 50, y, { width: 260 });
    doc.text(String(item.quantity), 330, y);
    doc.text(money(item.unitPrice * 100), 390, y);
    doc.text(money(item.quantity * item.unitPrice * 100), 470, y);
    doc.moveDown();
  });
  doc.moveDown().fontSize(18).text(`Total ${money(invoice.total_cents)}`, { align: "right" });
  if (invoice.notes) doc.moveDown().fontSize(11).text(invoice.notes);
  doc.end();

  await done;
  const body = Buffer.concat(chunks);
  return new Response(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoice.invoice_number}.pdf"`
    }
  });
}
