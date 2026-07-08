import AppShell from "@/components/AppShell";
import { currentUser } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import Link from "next/link";

export default async function Pricing({ searchParams }) {
  const user = await currentUser();
  const params = await searchParams;
  const body = (
    <>
      <h1 className="page-title">Choose your plan</h1>
      {params?.limit && <div className="notice">You reached your current plan limit. Upgrade to keep creating invoices.</div>}
      <div className="grid">
        {Object.entries(PLANS).map(([key, plan]) => (
          <div className="card" key={key}>
            <h2>{plan.name}</h2>
            <div className="price">{plan.price}<span style={{ fontSize: 16 }}>/mo</span></div>
            <p>{plan.description}</p>
            <p>{plan.monthlyLimit === Infinity ? "Unlimited invoices" : `${plan.monthlyLimit} invoices`}</p>
            {key === "free" ? (
              <Link className="btn secondary" href={user ? "/dashboard" : "/signup"}>Use free</Link>
            ) : (
              <form action="/api/stripe/checkout" method="POST">
                <input type="hidden" name="plan" value={key} />
                <button className="btn" type="submit">Subscribe</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </>
  );

  if (!user) {
    return (
      <div className="section">
        <header className="nav" style={{ paddingLeft: 0, paddingRight: 0 }}>
          <Link className="brand" href="/"><span className="mark">IF</span><span>InvoiceFlow</span></Link>
          <Link className="btn" href="/signup">Start free</Link>
        </header>
        {body}
      </div>
    );
  }
  return <AppShell user={user}>{body}</AppShell>;
}
