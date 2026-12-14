import {
  runProtectedFetch,
  runProtectedMutation,
} from "@/lib/actions/protected-mutation"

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
  verifiedByStripeApi?: boolean
  isPremiumActive: boolean
  createdAt: string
  paidAt?: string | null
}

async function fetchPaymentApi(
  expressPath: string,
  nextFallbackPath: string,
  init?: RequestInit
) {
  try {
    const method = (init?.method || "GET").toUpperCase()
    const data =
      typeof init?.body === "string" ? JSON.parse(init.body) : undefined
    const response = method === "GET"
      ? await runProtectedFetch(expressPath)
      : await runProtectedMutation(expressPath, method, data)

    if (response.status === 404 && !expressPath.startsWith("/payments/status/")) {
      return await fetch(nextFallbackPath, init)
    }

    return {
      ok: response.ok,
      status: response.status,
      json: async () => response.result,
    }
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
  const nextPath = `/api/stripe/session-status?${params.toString()}`
  const response = await fetchPaymentApi(
    `/payments/status/${encodeURIComponent(sessionId)}`,
    nextPath,
    { cache: "no-store" }
  )

  const result = (await response.json().catch(() => null)) as
    | (CheckoutSessionStatusResponse & { message?: string; error?: string })
    | null

  // If the remote Express backend failed (e.g. cross-origin cookie 401/404) or still reports
  // "pending" / not yet Premium, verify directly through our same-origin Next.js route.
  if (
    !response.ok ||
    !result ||
    result.status === "pending" ||
    !result.isPremiumActive
  ) {
    const localVerify = await fetch(nextPath, { cache: "no-store" }).catch(
      () => null
    )
    if (localVerify?.ok) {
      const verified = (await localVerify
        .json()
        .catch(() => null)) as CheckoutSessionStatusResponse | null
      if (verified) return verified
    }

    if (!response.ok) {
      const localErr = localVerify
        ? await localVerify.json().catch(() => null)
        : null
      throw new Error(
        localErr?.message ||
          localErr?.error ||
          result?.message ||
          result?.error ||
          "Failed to verify checkout status."
      )
    }
  }

  return result as CheckoutSessionStatusResponse
}
