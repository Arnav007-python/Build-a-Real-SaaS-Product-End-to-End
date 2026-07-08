import Link from "next/link";
import { PLANS } from "@/lib/plans";

export default function Home() {
  return (
    <div className="shell">
      <header className="nav">
        <Link className="brand" href="/">
          <span className="mark">IF</span>
          <span>InvoiceFlow</span>
        </Link>
        <div className="navlinks">
          <Link href="/login">Log in</Link>
          <Link className="btn" href="/signup">Start free</Link>
        </div>
      </header>

      <section className="hero">
        <div>
          <h1>Invoices that get out the door before the coffee cools.</h1>
          <p>
            InvoiceFlow helps freelancers save clients, generate polished PDF invoices,
            track payment status, and upgrade when the business grows.
          </p>
          <div className="actions">
            <Link className="btn" href="/signup">Create your account</Link>
            <Link className="btn secondary" href="/pricing">View pricing</Link>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="invoice-paper">
            <div className="invoice-row">
              <strong>Invoice #1042</strong>
              <span style={{ color: "var(--brand)", fontWeight: 800 }}>$2,450.00</span>
            </div>
            <p style={{ color: "var(--muted)" }}>Brightline Studio</p>
            <span className="bar" style={{ width: "82%" }} />
            <br />
            <span className="bar" style={{ width: "64%" }} />
            <br />
            <div className="invoice-row">
              <span>Design sprint</span>
              <strong>$1,800</strong>
            </div>
            <div className="invoice-row">
              <span>Landing page polish</span>
              <strong>$650</strong>
            </div>
            <p style={{ color: "var(--gold)", fontWeight: 800, marginTop: 24 }}>Unpaid</p>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Everything a tiny billing desk needs.</h2>
        <p className="lead">Built as a real SaaS workflow, from signup through paid plan gates.</p>
        <div className="grid">
          <div className="card"><h3>Client records</h3><p>Save client names, emails, companies, and addresses per account.</p></div>
          <div className="card"><h3>PDF invoices</h3><p>Create line items, due dates, notes, totals, and downloadable PDFs.</p></div>
          <div className="card"><h3>Stripe billing</h3><p>Checkout upgrades accounts through webhooks, with cancellation from billing.</p></div>
        </div>
      </section>

      <section className="section" id="pricing">
        <h2>Pricing</h2>
        <p className="lead">Start free, then unlock more invoice volume when you need it.</p>
        <div className="grid">
          {Object.entries(PLANS).map(([key, plan]) => (
            <div className="card" key={key}>
              <h3>{plan.name}</h3>
              <div className="price">{plan.price}<span style={{ fontSize: 16 }}>/mo</span></div>
              <p>{plan.description}</p>
              <p><strong>{plan.monthlyLimit === Infinity ? "Unlimited" : plan.monthlyLimit}</strong> invoices</p>
              <Link className="btn" href={key === "free" ? "/signup" : "/pricing"}>{key === "free" ? "Start free" : "Subscribe"}</Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
