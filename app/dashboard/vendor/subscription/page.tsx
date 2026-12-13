"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  Check,
  Crown,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth-client"
import {
  cancelVendorSubscription,
  createPremiumCheckoutSession,
  getVendorSubscription,
  type VendorSubscriptionSummary,
} from "@/lib/actions/subscription"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

const FREE_FEATURES = [
  "Maximum 3 Active Services",
  "Basic Vendor Dashboard",
  "Booking Request Management",
]

const PREMIUM_FEATURES = [
  "Unlimited Active Services",
  "Premium Vendor Badge",
  "Featured Service Placement",
  "All Free Plan Features",
]

function formatTxDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function getTxStatusBadge(status: string) {
  const s = status.toLowerCase()
  if (s === "completed") {
    return {
      label: "Completed",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900",
    }
  }
  if (s === "pending") {
    return {
      label: "Pending",
      className:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900",
    }
  }
  if (s === "failed") {
    return {
      label: "Failed",
      className:
        "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900",
    }
  }
  return {
    label: "Cancelled",
    className:
      "bg-red-600 text-white border-red-600 dark:bg-red-900 dark:text-red-100",
  }
}

export default function VendorSubscriptionPage() {
  const { data: session, isPending: sessionLoading, refetch } = useSession()
  const role = session?.user?.role

  const [summary, setSummary] =
    React.useState<VendorSubscriptionSummary | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [checkoutLoading, setCheckoutLoading] = React.useState(false)
  const [stripeSetupNotice, setStripeSetupNotice] = React.useState<
    string | null
  >(null)
  const [cancelOpen, setCancelOpen] = React.useState(false)
  const [cancelling, setCancelling] = React.useState(false)

  const loadSubscription = React.useCallback(async () => {
    try {
      setLoading(true)
      setErrorMsg(null)
      const data = await getVendorSubscription()
      setSummary(data)
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to load subscription details."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    if (sessionLoading || role !== "vendor") return
    let active = true
    getVendorSubscription()
      .then((data) => {
        if (!active) return
        setSummary(data)
        setErrorMsg(null)
      })
      .catch((err: unknown) => {
        if (!active) return
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to load subscription details."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [role, sessionLoading])

  const handleUpgrade = async () => {
    setCheckoutLoading(true)
    setStripeSetupNotice(null)
    try {
      const res = await createPremiumCheckoutSession()
      if (res.setupRequired) {
        const msg =
          res.error ||
          "Stripe is not configured yet. Add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in your server environment to enable Test Mode checkout."
        setStripeSetupNotice(msg)
        toast.info("Stripe Test Mode needs API keys in .env before checkout.")
        return
      }
      if (res.url) {
        window.location.href = res.url
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to start Stripe Checkout."
      )
    } finally {
      setCheckoutLoading(false)
    }
  }

  const handleCancelSubscription = async () => {
    setCancelling(true)
    try {
      const res = await cancelVendorSubscription()
      toast.success(res.message)
      setCancelOpen(false)
      await Promise.all([loadSubscription(), refetch?.()])
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to cancel subscription."
      )
    } finally {
      setCancelling(false)
    }
  }

  if (sessionLoading || (role === "vendor" && loading && !summary)) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading subscription details...
        </div>
      </div>
    )
  }

  if (!session?.user || role !== "vendor") {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card>
          <CardContent className="flex flex-col items-center py-10 text-center">
            <ShieldAlert className="size-10 text-rose-600" />
            <h1 className="mt-3 font-serif text-xl font-bold">
              Vendor Access Only
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Subscription plans and Stripe billing are only available to
              registered wedding vendors.
            </p>
            <Link href="/" className="mt-5">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const sessionPremium =
    session?.user?.premium === true ||
    (session?.user?.subscriptionPlan === "premium" &&
      session?.user?.subscriptionStatus === "active")
  const isPremium = Boolean(summary?.isPremium || sessionPremium)
  const cancelAtPeriodEnd = summary?.cancelAtPeriodEnd ?? false
  const periodEndDate = summary?.currentPeriodEnd || summary?.subscriptionExpiresAt
  const activeCount = summary?.activeServicesCount ?? 0
  const freeLimit = summary?.freeLimit ?? 3
  const transactions = summary?.transactions ?? []

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
            Subscription &amp; Billing
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose the plan that fits your wedding business. Premium unlocks
            unlimited services and featured placement.
          </p>
        </div>
        <Link href="/payment">
          <Button variant="outline" size="sm" className="rounded-lg">
            Dedicated Checkout Page
          </Button>
        </Link>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {stripeSetupNotice && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-semibold">Stripe Test Mode Setup Pending</p>
            <p>{stripeSetupNotice}</p>
            <p className="text-[11px] opacity-85">
              Once added (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`),
              clicking Upgrade to Premium will launch Stripe Checkout and verify
              payments automatically via `/api/stripe/webhook`.
            </p>
          </div>
        </div>
      )}

      {/* Active Plan Status Banner */}
      <Card className="rounded-2xl border-border/70 py-0 shadow-xs">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active Plan Status
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-serif text-xl font-bold text-foreground">
                {isPremium ? "Premium Plan" : "Free Plan"}
              </span>
              {isPremium ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  Unlimited Active Services ({activeCount} published)
                </span>
              ) : (
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-[#881c36] dark:bg-rose-950/50 dark:text-rose-300">
                  {activeCount} / {freeLimit} Active Services
                </span>
              )}
            </div>
          </div>

          {isPremium ? (
            cancelAtPeriodEnd ? (
              <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                Cancels{" "}
                {periodEndDate
                  ? `on ${formatTxDate(periodEndDate)}`
                  : "at period end"}
              </span>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelOpen(true)}
                className="rounded-lg border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                Cancel Subscription
              </Button>
            )
          ) : (
            <Button
              type="button"
              disabled={checkoutLoading}
              onClick={handleUpgrade}
              className="gap-1.5 rounded-lg bg-[#881c36] text-white hover:bg-[#72162c]"
            >
              {checkoutLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Crown className="size-4" />
              )}
              <span>
                {checkoutLoading ? "Redirecting..." : "Upgrade to Premium"}
              </span>
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Two Plan Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Free Plan */}
        <Card
          className={cn(
            "flex flex-col justify-between rounded-2xl shadow-xs",
            !isPremium
              ? "border-[#881c36]/50 ring-1 ring-[#881c36]/15"
              : "border-border/70"
          )}
        >
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="font-serif text-xl">Free Plan</CardTitle>
              {!isPremium && (
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-[#881c36] dark:bg-rose-950/50 dark:text-rose-300">
                  Current Plan
                </span>
              )}
            </div>
            <CardDescription>
              Ideal for boutique vendors getting started on WedPlan.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-4xl font-bold text-foreground">
                $0
              </span>
              <span className="text-xs text-muted-foreground">/ month</span>
            </div>

            <ul className="space-y-2.5 text-sm text-foreground/90">
              {FREE_FEATURES.map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-muted-foreground" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Premium Plan */}
        <Card
          className={cn(
            "flex flex-col justify-between rounded-2xl bg-amber-50/30 shadow-xs dark:bg-amber-950/10",
            isPremium
              ? "border-emerald-500/60 ring-1 ring-emerald-500/20"
              : "border-amber-300/80 dark:border-amber-800/70"
          )}
        >
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 font-serif text-xl">
                <Crown className="size-4 text-amber-500" />
                <span>Premium Plan</span>
              </CardTitle>
              {isPremium ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  Current Plan
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                  Recommended
                </span>
              )}
            </div>
            <CardDescription>
              Built for established wedding studios scaling bookings.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-4xl font-bold text-foreground">
                $29
              </span>
              <span className="text-xs text-muted-foreground">/ month</span>
            </div>

            <ul className="space-y-2.5 text-sm text-foreground/90">
              {PREMIUM_FEATURES.map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {!isPremium ? (
              <Button
                type="button"
                disabled={checkoutLoading}
                onClick={handleUpgrade}
                className="h-10 w-full gap-1.5 rounded-lg bg-[#881c36] text-white hover:bg-[#72162c]"
              >
                {checkoutLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Crown className="size-4" />
                )}
                <span>
                  {checkoutLoading
                    ? "Starting Checkout..."
                    : "Upgrade to Premium"}
                </span>
              </Button>
            ) : (
              <div className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Sparkles className="size-3.5" />
                <span>Premium Benefits Active</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment History Table */}
      <Card className="rounded-2xl border-border/70 shadow-xs">
        <CardHeader>
          <CardTitle className="font-serif text-lg">
            Your Payment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No payment transactions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 pr-4">Plan</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right sm:text-left">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {transactions.map((tx) => {
                    const badge = getTxStatusBadge(tx.status)
                    return (
                      <tr key={tx._id} className="text-xs">
                        <td className="py-3 pr-4 font-medium text-foreground">
                          {tx.plan}
                        </td>
                        <td className="py-3 pr-4 text-foreground">
                          ${tx.amount.toLocaleString()}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 text-right text-muted-foreground sm:text-left">
                          {formatTxDate(tx.paidAt || tx.createdAt)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          if (!cancelling) setCancelOpen(open)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Premium Subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              Cancelling returns your account to the Free Plan (maximum 3 active
              services). Existing services above 3 will need to be managed under
              Free Plan rules.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>
              Keep Premium
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelling}
              onClick={handleCancelSubscription}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {cancelling ? "Cancelling..." : "Confirm Cancellation"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
