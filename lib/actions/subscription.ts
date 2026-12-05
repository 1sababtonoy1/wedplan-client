export interface TransactionRecord {
  _id: string
  sessionId?: string
  plan: string
  amount: number
  currency?: string
  status: "pending" | "completed" | "cancelled" | "failed" | "expired" | string
  createdAt: string
  paidAt?: string
}

export interface VendorSubscriptionSummary {
  plan: "free" | "premium"
  status: string
  isPremium: boolean
  activeServicesCount: number
  freeLimit: number
  canPublishMoreServices: boolean
  stripeConfigured: boolean
  subscriptionExpiresAt?: string | null
  transactions: TransactionRecord[]
}

export interface CheckoutSessionResponse {
  url?: string
  configured?: boolean
  setupRequired?: boolean
  error?: string
}

export interface CheckoutSessionStatusResponse {
  plan: string
  amount: number
  currency: string
  status: string
  verifiedByWebhook: boolean
  isPremiumActive: boolean
  createdAt: string
  paidAt?: string
}

export async function getVendorSubscription(): Promise<VendorSubscriptionSummary> {
  const response = await fetch("/api/vendor/subscription", {
    cache: "no-store",
  })

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || "Failed to load subscription details.")
  }

  return result
}

export async function createPremiumCheckoutSession(): Promise<CheckoutSessionResponse> {
  const response = await fetch("/api/stripe/create-checkout-session", {
    method: "POST",
    headers: { "content-type": "application/json" },
  })

  const result = (await response.json().catch(() => null)) as
    | CheckoutSessionResponse
    | null

  if (response.status === 503 && result?.setupRequired) {
    return result
  }

  if (!response.ok) {
    throw new Error(
      result?.error || "Failed to start Stripe Checkout session."
    )
  }

  return result || {}
}

export async function cancelVendorSubscription(): Promise<{
  plan: string
  status: string
  message: string
}> {
  const response = await fetch("/api/vendor/subscription/cancel", {
    method: "POST",
    headers: { "content-type": "application/json" },
  })

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || "Failed to cancel subscription.")
  }

  return result
}

export async function getCheckoutSessionStatus(
  sessionId: string
): Promise<CheckoutSessionStatusResponse> {
  const params = new URLSearchParams({ session_id: sessionId })
  const response = await fetch(
    `/api/stripe/session-status?${params.toString()}`,
    { cache: "no-store" }
  )

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || "Failed to verify checkout status.")
  }

  return result
}
