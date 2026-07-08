# InvoiceFlow

InvoiceFlow is a complete hackathon SaaS prototype for freelancers: landing page, email/password auth, persisted invoices, PDF generation, Stripe test-mode subscriptions, webhook-driven plan upgrades, feature gates, and billing cancellation.

## Product

- Marketing page with value proposition, features, and pricing.
- Email/password signup and login with persistent HTTP-only session cookies.
- File-backed JSON database for users, sessions, clients, and invoices.
- Invoice creator with real line items, totals, status tracking, and downloadable PDFs.
- Free, Starter, and Pro plan gates.
- Stripe Checkout subscriptions and server-side webhook handling.
- Billing page with current plan and cancellation.

## Local setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000`.

## Stripe setup

1. Create two recurring Stripe test prices and paste them into `STRIPE_STARTER_PRICE_ID` and `STRIPE_PRO_PRICE_ID`.
2. Set `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` from Stripe test mode.
3. Run a local webhook listener:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

4. Paste the generated `whsec_...` value into `STRIPE_WEBHOOK_SECRET`.
5. Use Stripe test card `4242 4242 4242 4242` with any future expiry and CVC.

The app upgrades accounts in `checkout.session.completed`, refreshes paid subscriptions in `invoice.paid`, and downgrades canceled subscriptions in `customer.subscription.deleted`.

## Deployment

Deploy to Vercel or another Node host with the same environment variables. For Vercel, set `APP_URL` to the public deployment URL and configure a Stripe webhook endpoint pointing to:

```text
https://your-domain.example/api/stripe/webhook
```

The local JSON database is suitable for this prototype and keeps the project easy to run in a hackathon environment. For a production multi-instance deployment, move the `lib/db.js` persistence layer to Postgres or another managed database.

## Demo script

1. Land on the home page and click **Create your account**.
2. Sign up, create an invoice, and download the PDF.
3. Create invoices until the Free limit blocks creation.
4. Open pricing, choose Starter or Pro, and pay with the Stripe test card.
5. Confirm the webhook upgraded the billing page plan.
6. Cancel from Billing and confirm the account returns to Free.
