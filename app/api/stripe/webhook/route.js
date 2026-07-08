import db from "@/lib/db";
import { planForPriceId } from "@/lib/plans";
import Stripe from "stripe";

export async function POST(request) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return new Response("Stripe webhook is not configured", { status: 500 });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    return new Response(`Webhook error: ${error.message}`, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const subscription = await stripe.subscriptions.retrieve(session.subscription);
    const priceId = subscription.items.data[0]?.price?.id;
    const plan = session.metadata?.plan || planForPriceId(priceId);
    db.prepare(
      `UPDATE users
       SET plan = ?, stripe_customer_id = ?, stripe_subscription_id = ?, subscription_status = ?
       WHERE id = ?`
    ).run(plan, session.customer, session.subscription, subscription.status, Number(session.metadata?.userId));
  }

  if (event.type === "invoice.paid") {
    const invoice = event.data.object;
    const subscriptionId = invoice.subscription;
    if (subscriptionId) {
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      const plan = subscription.metadata?.plan || planForPriceId(subscription.items.data[0]?.price?.id);
      db.prepare("UPDATE users SET plan = ?, subscription_status = ? WHERE stripe_subscription_id = ?").run(
        plan,
        subscription.status,
        subscriptionId
      );
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object;
    db.prepare(
      "UPDATE users SET plan = 'free', subscription_status = 'canceled', stripe_subscription_id = NULL WHERE stripe_subscription_id = ?"
    ).run(subscription.id);
  }

  return Response.json({ received: true });
}
