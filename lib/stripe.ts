import Stripe from "stripe"

export const FREE_PLAN_SERVICE_LIMIT = 3
export const PREMIUM_PLAN_PRICE_USD = 29

function assertServerSide() {
  if (typeof window !== "undefined") {
    throw new Error("Stripe helpers must only run on the server.")
  }
}

export function isStripeConfigured(): boolean {
  assertServerSide()
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim())
}

export function getStripeWebhookSecret(): string {
  assertServerSide()
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() || ""
}

const stripeKey = process.env.STRIPE_SECRET_KEY?.trim()

export const stripe: Stripe = new Stripe(
  stripeKey || "sk_test_placeholder_not_configured"
)

function getStripeClient(): Stripe {
  assertServerSide()
  const key = process.env.STRIPE_SECRET_KEY?.trim()
  if (!key) {
    throw new Error(
      "Stripe is not configured yet. Add STRIPE_SECRET_KEY in your server environment."
    )
  }
  return new Stripe(key)
}

export interface CreateCheckoutSessionInput {
  vendorId: string
  vendorEmail: string
  vendorName?: string
  origin: string
}

export interface StripeCheckoutSessionResult {
  id: string
  url: string
  customer?: string | null
  subscription?: string | null
}

export async function createStripeCheckoutSession(
  input: CreateCheckoutSessionInput
): Promise<StripeCheckoutSessionResult> {
  const client = getStripeClient()
  const priceId = process.env.STRIPE_PREMIUM_PRICE_ID?.trim()

  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = priceId
    ? {
        price: priceId,
        quantity: 1,
      }
    : {
        price_data: {
          currency: "usd",
          unit_amount: PREMIUM_PLAN_PRICE_USD * 100,
          recurring: {
            interval: "month",
          },
          product_data: {
            name: "WedPlan Premium Plan",
            description:
              "Unlimited active wedding services, Premium Vendor badge, and featured placement.",
          },
        },
        quantity: 1,
      }

  const session = await client.checkout.sessions.create({
    mode: "subscription",
    customer_email: input.vendorEmail,
    client_reference_id: input.vendorId,
    success_url: `${input.origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/payment/cancel?session_id={CHECKOUT_SESSION_ID}`,
    line_items: [lineItem],
    metadata: {
      vendorId: input.vendorId,
      vendorEmail: input.vendorEmail,
      ...(input.vendorName ? { vendorName: input.vendorName } : {}),
      plan: "premium",
    },
    subscription_data: {
      metadata: {
        vendorId: input.vendorId,
        vendorEmail: input.vendorEmail,
        plan: "premium",
      },
    },
  })

  if (!session.url) {
    throw new Error("Stripe Checkout session URL was not returned.")
  }

  return {
    id: session.id,
    url: session.url,
    customer: typeof session.customer === "string" ? session.customer : null,
    subscription:
      typeof session.subscription === "string" ? session.subscription : null,
  }
}

export async function cancelStripeSubscription(stripeSubscriptionId: string) {
  const client = getStripeClient()
  return client.subscriptions.cancel(stripeSubscriptionId)
}

export async function retrieveStripeCheckoutSession(sessionId: string) {
  const client = getStripeClient()
  return client.checkout.sessions.retrieve(sessionId)
}

export function constructStripeWebhookEvent(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string
): Stripe.Event {
  assertServerSide()
  const client = stripe ?? new Stripe("sk_test_webhook_verifier_placeholder")
  return client.webhooks.constructEvent(rawBody, signatureHeader, webhookSecret)
}
