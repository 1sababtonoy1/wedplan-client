export interface TransactionRecord {
  _id: string
  sessionId?: string
  plan: string
  amount: number
  currency?: string
  status:
    | "pending"
    | "completed"
    | "cancelled"
    | "failed"
    | "expired"
    | string
  createdAt: string
  paidAt?: string | null
}

export interface VendorSubscriptionSummary {
  plan?: "free" | "premium"
  status?: string
  isPremium: boolean
  activeServicesCount: number
  freeLimit: number
  canPublishMoreServices?: boolean
  stripeConfigured: boolean
  cancelAtPeriodEnd?: boolean
  currentPeriodEnd?: string | null
  subscriptionExpiresAt?: string | null
  transactions: TransactionRecord[]
}

export interface CheckoutSessionResponse {
  url?: string
  configured?: boolean
  setupRequired?: boolean
  error?: string
  message?: string
}

export interface CheckoutSessionStatusResponse {
  sessionId?: string
  plan: string
  amount: number
  currency?: string
  status: string
  verifiedByWebhook: boolean
  isPremiumActive: boolean
  createdAt: string
  paidAt?: string | null
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

async function fetchPaymentApi(
  expressPath: string,
  nextFallbackPath: string,
  init?: RequestInit
) {
  try {
    const response = await fetch(`${BASE_URL}${expressPath}`, {
      ...init,
      credentials: "include",
    })
    const isNonJson403 =
      response.status === 403 &&
      !(response.headers.get("content-type") || "").includes("application/json")
    // Fall back to Next.js API route if Express doesn't have the route or macOS AirTunes intercepts :5000
    if (
      isNonJson403 ||
      (response.status === 404 && !expressPath.startsWith("/payments/status/"))
    ) {
      return await fetch(nextFallbackPath, init)
    }
    return response
  } catch {
    return await fetch(nextFallbackPath, init)
  }
}

export async function getVendorSubscription(): Promise<VendorSubscriptionSummary> {
  const response = await fetchPaymentApi(
    "/subscription",
    "/api/vendor/subscription",
    { cache: "no-store" }
  )

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      result?.message ||
        result?.error ||
        "Failed to load subscription details."
    )
  }

  return result
}

export async function createPremiumCheckoutSession(): Promise<CheckoutSessionResponse> {
  const response = await fetchPaymentApi(
    "/payments/create-checkout-session",
    "/api/stripe/create-checkout-session",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
    }
  )

  const result = (await response.json().catch(() => null)) as
    | CheckoutSessionResponse
    | null

  if (response.status === 503 && result?.setupRequired) {
    return {
      ...result,
      error: result.error || result.message,
    }
  }

  if (!response.ok) {
    throw new Error(
      result?.message ||
        result?.error ||
        "Failed to start Stripe Checkout session."
    )
  }

  return result || {}
}

export async function cancelVendorSubscription(): Promise<{
  plan?: string
  status?: string
  currentPeriodEnd?: string | null
  message: string
}> {
  const response = await fetchPaymentApi(
    "/subscription/cancel",
    "/api/vendor/subscription/cancel",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
    }
  )

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      result?.message || result?.error || "Failed to cancel subscription."
    )
  }

  return result
}

export async function getCheckoutSessionStatus(
  sessionId: string
): Promise<CheckoutSessionStatusResponse> {
  const params = new URLSearchParams({ session_id: sessionId })
  const response = await fetchPaymentApi(
    `/payments/status/${encodeURIComponent(sessionId)}`,
    `/api/stripe/session-status?${params.toString()}`,
    { cache: "no-store" }
  )

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      result?.message || result?.error || "Failed to verify checkout status."
    )
  }

  return result
}
