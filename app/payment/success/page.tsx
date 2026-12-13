"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react"
import { useSession } from "@/lib/auth-client"
import {
  getCheckoutSessionStatus,
  type CheckoutSessionStatusResponse,
} from "@/lib/actions/subscription"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("session_id")?.trim() || ""

  const { data: session, isPending: sessionLoading, refetch } = useSession()
  const role = session?.user?.role

  const [txStatus, setTxStatus] =
    React.useState<CheckoutSessionStatusResponse | null>(null)
  const [loading, setLoading] = React.useState(Boolean(sessionId))
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  const checkStatus = React.useCallback(async () => {
    if (!sessionId) return
    try {
      setLoading(true)
      setErrorMsg(null)
      const data = await getCheckoutSessionStatus(sessionId)
      setTxStatus(data)
      if (data.isPremiumActive) {
        await refetch?.()
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to verify checkout transaction."
      )
    } finally {
      setLoading(false)
    }
  }, [refetch, sessionId])

  React.useEffect(() => {
    if (sessionLoading || role !== "vendor" || !sessionId) return
    let active = true
    getCheckoutSessionStatus(sessionId)
      .then((data) => {
        if (!active) return
        setTxStatus(data)
        setErrorMsg(null)
        if (data.isPremiumActive) {
          refetch?.()
        }
      })
      .catch((err: unknown) => {
        if (!active) return
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Unable to verify checkout transaction."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [refetch, role, sessionId, sessionLoading])

  React.useEffect(() => {
    if (
      sessionLoading ||
      role !== "vendor" ||
      !sessionId ||
      txStatus?.status !== "pending"
    ) {
      return
    }

    let attempts = 0
    const timer = setInterval(() => {
      attempts += 1
      if (attempts > 12) {
        clearInterval(timer)
        return
      }
      getCheckoutSessionStatus(sessionId)
        .then((data) => {
          setTxStatus(data)
          if (data.isPremiumActive) {
            refetch?.()
            clearInterval(timer)
          }
        })
        .catch(() => {
          // Keep polling until max attempts
        })
    }, 1500)

    return () => clearInterval(timer)
  }, [refetch, role, sessionId, sessionLoading, txStatus?.status])

  if (sessionLoading || (role === "vendor" && loading && !txStatus && !errorMsg)) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center py-24 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" />
        Checking verified payment status...
      </div>
    )
  }

  if (!session?.user || role !== "vendor") {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Card className="rounded-2xl shadow-xs">
          <CardContent className="flex flex-col items-center p-8 text-center">
            <ShieldAlert className="size-10 text-rose-600" />
            <h1 className="mt-3 font-serif text-xl font-bold">
              Vendor Verification Required
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Sign in as the vendor who initiated checkout to view your verified
              subscription receipt.
            </p>
            <Link href="/sign-in" className="mt-5">
              <Button className="bg-[#881c36] text-white hover:bg-[#72162c]">
                Sign In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!sessionId || errorMsg) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Card className="rounded-2xl shadow-xs">
          <CardContent className="flex flex-col items-center p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <XCircle className="size-6" />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-bold text-foreground">
              Verification Unavailable
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {errorMsg ||
                "Missing Stripe checkout session ID. Subscriptions are activated only after server-side Stripe verification."}
            </p>
            <Link href="/dashboard/vendor/subscription" className="mt-6">
              <Button className="bg-[#881c36] text-white hover:bg-[#72162c]">
                View Subscription
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isCompleted =
    txStatus?.status === "completed" &&
    (txStatus?.verifiedByWebhook || txStatus?.verifiedByStripeApi) &&
    txStatus?.isPremiumActive

  const isTerminalFailure =
    txStatus?.status === "expired" ||
    txStatus?.status === "cancelled" ||
    txStatus?.status === "failed"

  if (!isCompleted) {
    if (isTerminalFailure) {
      return (
        <div className="mx-auto max-w-md px-4 py-16">
          <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardContent className="space-y-5 p-8 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                <XCircle className="size-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-serif text-2xl font-bold text-foreground">
                  Checkout {txStatus.status === "expired" ? "Expired" : "Not Completed"}
                </h1>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Stripe reports this checkout session was not paid. No Premium
                  access was activated.
                </p>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Link href="/dashboard/vendor/subscription" className="block">
                  <Button type="button" variant="outline" className="w-full">
                    View Subscription
                  </Button>
                </Link>
                <Link href="/payment" className="block">
                  <Button
                    type="button"
                    className="w-full bg-[#881c36] text-white hover:bg-[#72162c]"
                  >
                    Try Again
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }

    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Card className="rounded-2xl border-border/70 shadow-xs">
          <CardContent className="space-y-5 p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <Clock className="size-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-serif text-2xl font-bold text-foreground">
                Confirming Stripe Payment...
              </h1>
              <p className="text-xs leading-relaxed text-muted-foreground">
                We are waiting for Stripe&apos;s verified payment confirmation
                before showing your Premium access.
              </p>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Plan</span>
                <span className="flex items-center gap-1 font-medium text-foreground">
                  <Crown className="size-3.5 text-amber-500" />
                  {txStatus?.plan || "Premium"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-semibold text-foreground">
                  ${txStatus?.amount ?? 29}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Transaction Status
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-700 capitalize">
                  {txStatus?.status || "pending"}
                </span>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <Button
                type="button"
                onClick={checkStatus}
                disabled={loading}
                className="gap-1.5 bg-[#881c36] text-white hover:bg-[#72162c]"
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}
                <span>Refresh Status</span>
              </Button>
              <Link href="/dashboard/vendor/subscription" className="block">
                <Button type="button" variant="outline" className="w-full">
                  View Subscription
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="rounded-2xl border-border/70 shadow-xs">
        <CardContent className="space-y-6 p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="size-6" />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-serif text-2xl font-bold text-foreground">
              Welcome to WedPlan Premium!
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your Stripe payment is verified, your transaction is recorded, and
              your Premium Vendor benefits are now active.
            </p>
          </div>

          <div className="space-y-2.5 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Plan</span>
              <span className="flex items-center gap-1 font-semibold text-foreground">
                <Crown className="size-3.5 text-amber-500" />
                {txStatus.plan}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-semibold text-foreground">
                ${txStatus.amount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Transaction Status</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Completed
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Date</span>
              <span className="font-medium text-foreground">
                {formatDate(txStatus.paidAt || txStatus.createdAt)}
              </span>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link href="/dashboard/vendor/subscription" className="block">
              <Button className="w-full rounded-lg bg-[#881c36] text-white hover:bg-[#72162c]">
                View Subscription
              </Button>
            </Link>
            <Link href="/dashboard/vendor/add-service" className="block">
              <Button variant="outline" className="w-full rounded-lg">
                Publish a Service
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function PaymentSuccessPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto flex max-w-md items-center justify-center py-24 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading payment confirmation...
        </div>
      }
    >
      <PaymentSuccessContent />
    </React.Suspense>
  )
}
