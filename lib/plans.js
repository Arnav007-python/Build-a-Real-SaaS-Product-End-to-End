export const PLANS = {
  free: {
    name: "Free",
    monthlyLimit: 3,
    price: "$0",
    description: "Try the workflow with up to 3 invoices."
  },
  starter: {
    name: "Starter",
    monthlyLimit: 25,
    price: "$9",
    priceEnv: "STRIPE_STARTER_PRICE_ID",
    description: "For freelancers sending invoices every week."
  },
  pro: {
    name: "Pro",
    monthlyLimit: Infinity,
    price: "$19",
    priceEnv: "STRIPE_PRO_PRICE_ID",
    description: "Unlimited invoices for growing solo businesses."
  }
};

export function planForPriceId(priceId) {
  if (priceId && priceId === process.env.STRIPE_STARTER_PRICE_ID) return "starter";
  if (priceId && priceId === process.env.STRIPE_PRO_PRICE_ID) return "pro";
  return "free";
}

export function canCreateInvoice(user, invoiceCount) {
  const plan = PLANS[user?.plan || "free"] || PLANS.free;
  return plan.monthlyLimit === Infinity || invoiceCount < plan.monthlyLimit;
}
