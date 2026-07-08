import AppShell from "@/components/AppShell";
import { currentUser } from "@/lib/auth";
import db from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { redirect } from "next/navigation";
import Stripe from "stripe";

async function cancelSubscription() {
  "use server";
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.stripe_subscription_id && process.env.STRIPE_SECRET_KEY) {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    await stripe.subscriptions.cancel(user.stripe_subscription_id);
  }
  db.prepare(
    "UPDATE users SET plan = 'free', subscription_status = 'canceled', stripe_subscription_id = NULL WHERE id = ?"
  ).run(user.id);
  redirect("/billing?canceled=1");
}

export default async function Billing({ searchParams }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const params = await searchParams;
  const plan = PLANS[user.plan] || PLANS.free;

  return (
    <AppShell user={user}>
      <h1 className="page-title">Billing</h1>
      {params?.success && <div className="notice">Checkout finished. Stripe will confirm the upgrade through the webhook.</div>}
      {params?.canceled && <div className="notice">Your subscription was canceled and your account is back on Free.</div>}
      {params?.error && <div className="error">{params.error}</div>}
      <div className="card">
        <h2>{plan.name} plan</h2>
        <p>{plan.description}</p>
        <p>Status: {user.subscription_status}</p>
        <p>Limit: {plan.monthlyLimit === Infinity ? "Unlimited invoices" : `${plan.monthlyLimit} invoices`}</p>
        {user.plan === "free" ? (
          <a className="btn" href="/pricing">Upgrade</a>
        ) : (
          <form action={cancelSubscription}>
            <button className="btn danger" type="submit">Cancel subscription</button>
          </form>
        )}
      </div>
    </AppShell>
  );
}
