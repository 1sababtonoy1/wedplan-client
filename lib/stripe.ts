import crypto from "node:crypto"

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

function getStripeSecretKey(): string {
  assertServerSide()
  const key = process.env.STRIPE_SECRET_KEY?.trim()
  if (!key) {
    throw new Error(
      "Stripe is not configured yet. Add STRIPE_SECRET_KEY in your server environment."
    )
  }
  return key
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
  const secretKey = getStripeSecretKey()
  const priceId = process.env.STRIPE_PREMIUM_PRICE_ID?.trim()

  const params = new URLSearchParams()
  params.set("success_url", `${input.origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`)
  params.set("cancel_url", `${input.origin}/payment/cancel?session_id={CHECKOUT_SESSION_ID}`)
  params.set("customer_email", input.vendorEmail)
  params.set("client_reference_id", input.vendorId)
  params.set("metadata[vendorId]", input.vendorId)
  params.set("metadata[vendorEmail]", input.vendorEmail)
  if (input.vendorName) {
    params.set("metadata[vendorName]", input.vendorName)
  }
  params.set("metadata[plan]", "premium")

  if (priceId) {
    params.set("mode", "subscription")
    params.set("line_items[0][price]", priceId)
    params.set("line_items[0][quantity]", "1")
    params.set("subscription_data[metadata][vendorId]", input.vendorId)
    params.set("subscription_data[metadata][vendorEmail]", input.vendorEmail)
    params.set("subscription_data[metadata][plan]", "premium")
  } else {
    params.set("mode", "subscription")
    params.set("line_items[0][price_data][currency]", "usd")
    params.set(
      "line_items[0][price_data][unit_amount]",
      String(PREMIUM_PLAN_PRICE_USD * 100)
    )
    params.set(
      "line_items[0][price_data][recurring][interval]",
      "month"
    )
    params.set(
      "line_items[0][price_data][product_data][name]",
      "WedPlan Premium Plan"
    )
    params.set(
      "line_items[0][price_data][product_data][description]",
      "Unlimited active wedding services, Premium Vendor badge, and featured placement."
    )
    params.set("line_items[0][quantity]", "1")
    params.set("subscription_data[metadata][vendorId]", input.vendorId)
    params.set("subscription_data[metadata][vendorEmail]", input.vendorEmail)
    params.set("subscription_data[metadata][plan]", "premium")
  }

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  })

  const payload = (await response.json().catch(() => null)) as
    | {
        id?: string
        url?: string
        customer?: string | null
        subscription?: string | null
        error?: { message?: string }
      }
    | null

  if (!response.ok || !payload?.id || !payload?.url) {
    throw new Error(
      payload?.error?.message || "Failed to create Stripe Checkout session."
    )
  }

  return {
    id: payload.id,
    url: payload.url,
    customer: payload.customer,
    subscription: payload.subscription,
  }
}

export async function cancelStripeSubscription(stripeSubscriptionId: string) {
  const secretKey = getStripeSecretKey()
  const response = await fetch(
    `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(stripeSubscriptionId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    }
  )

  const payload = (await response.json().catch(() => null)) as {
    id?: string
    status?: string
    error?: { message?: string }
  } | null

  if (!response.ok) {
    throw new Error(
      payload?.error?.message || "Failed to cancel Stripe subscription."
    )
  }

  return payload
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSeconds = 300
): boolean {
  assertServerSide()
  if (!signatureHeader || !webhookSecret) return false

  const parts = signatureHeader.split(",").map((part) => part.trim())
  const timestampPart = parts.find((p) => p.startsWith("t="))
  const v1Signatures = parts
    .filter((p) => p.startsWith("v1="))
    .map((p) => p.slice(3))

  if (!timestampPart || v1Signatures.length === 0) return false

  const timestamp = Number.parseInt(timestampPart.slice(2), 10)
  if (!Number.isFinite(timestamp)) return false

  const nowSeconds = Math.floor(Date.now() / 1000)
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return false
  }

  const signedPayload = `${timestamp}.${rawBody}`
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(signedPayload, "utf8")
    .digest("hex")

  const expectedBuffer = Buffer.from(expected, "hex")
  return v1Signatures.some((sig) => {
    try {
      const sigBuffer = Buffer.from(sig, "hex")
      return (
        sigBuffer.length === expectedBuffer.length &&
        crypto.timingSafeEqual(sigBuffer, expectedBuffer)
      )
    } catch {
      return false
    }
  })
}
