import { currentUser } from "@/lib/auth";
import db from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { redirect } from "next/navigation";
import Stripe from "stripe";

export async function POST(request) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const formData = await request.formData();
  const planKey = String(formData.get("plan") || "");
  const plan = PLANS[planKey];
  if (!plan || !plan.priceEnv) redirect("/pricing");

  const priceId = process.env[plan.priceEnv];
  if (!process.env.STRIPE_SECRET_KEY || !priceId) {
    redirect("/billing?error=Stripe+is+not+configured");
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  let customerId = user.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, metadata: { userId: String(user.id) } });
    customerId = customer.id;
    db.prepare("UPDATE users SET stripe_customer_id = ? WHERE id = ?").run(customerId, user.id);
  }

  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/billing?success=1`,
    cancel_url: `${appUrl}/pricing`,
    metadata: { userId: String(user.id), plan: planKey },
    subscription_data: { metadata: { userId: String(user.id), plan: planKey } }
  });

  redirect(session.url);
}
