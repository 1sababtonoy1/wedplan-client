"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CreditCard,
  Crown,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth-client"
import {
  createPremiumCheckoutSession,
  getVendorSubscription,
  type VendorSubscriptionSummary,
} from "@/lib/actions/subscription"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const PREMIUM_BENEFITS = [
  "Publish unlimited active wedding services",
  "Featured Partner & Premium Vendor badge",
  "Priority placement in marketplace listings",
  "Secure Stripe billing & full transaction history",
]

export default function VendorPaymentPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const role = session?.user?.role

  const [summary, setSummary] =
    React.useState<VendorSubscriptionSummary | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [stripeSetupNotice, setStripeSetupNotice] = React.useState<
    string | null
  >(null)

  React.useEffect(() => {
    if (sessionLoading || role !== "vendor") return
    let active = true

    const loadSummary = async () => {
      try {
        setLoading(true)
        const data = await getVendorSubscription()
        if (active) setSummary(data)
      } catch {
        // Ignore silent fetch error; actions show errors if triggered
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSummary()
    return () => {
      active = false
    }
  }, [role, sessionLoading])

  const handleCheckout = async () => {
    setSubmitting(true)
    setStripeSetupNotice(null)
    try {
      const res = await createPremiumCheckoutSession()
      if (res.setupRequired) {
        const message =
          res.error ||
          "Stripe is not configured yet. Add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in your server .env file."
        setStripeSetupNotice(message)
        toast.info("Configure Stripe API keys in .env to launch Test Checkout.")
        return
      }
      if (res.url) {
        window.location.href = res.url
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to create Stripe Checkout session."
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (sessionLoading || (role === "vendor" && loading && !summary)) {
    return (
      <div className="mx-auto flex max-w-4xl items-center justify-center px-4 py-24 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" />
        Loading vendor payment details...
      </div>
    )
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="flex flex-col items-center py-10 text-center">
            <Lock className="size-9 text-[#881c36]" />
            <h1 className="mt-3 font-serif text-xl font-bold">
              Vendor Sign-In Required
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Sign in with your vendor account to upgrade your WedPlan
              subscription.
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

  if (role !== "vendor") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="flex flex-col items-center py-10 text-center">
            <ShieldAlert className="size-9 text-rose-600" />
            <h1 className="mt-3 font-serif text-xl font-bold">
              Vendor-Only Payment Page
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Only vendor accounts can purchase a Premium subscription to publish
              more than 3 active wedding services.
            </p>
            <Link href="/dashboard/customer" className="mt-5">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isPremium = summary?.isPremium ?? false
  const activeCount = summary?.activeServicesCount ?? 0
  const freeLimit = summary?.freeLimit ?? 3
  const stripeConfigured = summary?.stripeConfigured ?? false

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/dashboard/vendor/subscription"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        <span>Back to Subscription &amp; Billing</span>
      </Link>

      <div className="mt-4 space-y-2">
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          Upgrade to WedPlan Premium
        </h1>
        <p className="text-sm text-muted-foreground">
          Free Plan accounts can publish up to {freeLimit} active services.
          Upgrade via Stripe Checkout (Test Mode) to unlock unlimited active
          services.
        </p>
      </div>

      {(!stripeConfigured || stripeSetupNotice) && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-semibold">
              Stripe Test Mode Setup Deferred (Ready for Keys)
            </p>
            <p>
              {stripeSetupNotice ||
                "Stripe API keys are not set in .env yet. When you are ready to connect Stripe, add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET (optional STRIPE_PREMIUM_PRICE_ID) on the server."}
            </p>
            <p className="font-mono text-[11px] opacity-85">
              Webhook endpoint: /api/stripe/webhook
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Order Summary */}
        <Card className="rounded-2xl border-amber-300/80 bg-amber-50/25 shadow-xs lg:col-span-7 dark:border-amber-900/60 dark:bg-amber-950/10">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 font-serif text-xl">
                <Crown className="size-5 text-amber-500" />
                <span>WedPlan Premium Plan</span>
              </CardTitle>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                Test Mode
              </span>
            </div>
            <CardDescription>
              Monthly vendor subscription billed securely via Stripe Checkout.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="flex items-baseline justify-between rounded-xl border border-border/60 bg-background p-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Current Service Usage
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {isPremium
                    ? `${activeCount} Active Services (Unlimited)`
                    : `${activeCount} / ${freeLimit} Active Services Used`}
                </p>
              </div>
              <div className="text-right">
                <p className="font-serif text-3xl font-bold text-foreground">
                  $29
                </p>
                <p className="text-[11px] text-muted-foreground">per month</p>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-foreground/90">
              {PREMIUM_BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            {isPremium ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                  Your account already has an active Premium subscription.
                </div>
                <Link href="/dashboard/vendor/add-service" className="block">
                  <Button className="h-10 w-full rounded-lg bg-[#881c36] text-white hover:bg-[#72162c]">
                    Publish New Service
                  </Button>
                </Link>
              </div>
            ) : (
              <Button
                type="button"
                disabled={submitting}
                onClick={handleCheckout}
                className="h-11 w-full gap-2 rounded-xl bg-[#881c36] text-white hover:bg-[#72162c]"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CreditCard className="size-4" />
                )}
                <span>
                  {submitting
                    ? "Creating Stripe Checkout Session..."
                    : "Proceed to Stripe Checkout ($29/mo)"}
                </span>
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Security Guarantees */}
        <Card className="rounded-2xl border-border/70 shadow-xs lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-serif text-lg">
              <ShieldCheck className="size-5 text-emerald-600" />
              <span>Payment Security</span>
            </CardTitle>
            <CardDescription>
              Protected server-side Stripe verification workflow.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="font-semibold text-foreground">
                Verified Webhook Activation
              </p>
              <p className="mt-1">
                Premium access is granted only after Stripe&apos;s signed
                webhook (`checkout.session.completed`) confirms payment on the
                server.
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="font-semibold text-foreground">
                Authenticated Vendor Sessions
              </p>
              <p className="mt-1">
                Checkout sessions are bound directly to your signed-in vendor
                account (`{session.user.email}`) so no unauthorized user can
                create billing sessions for another vendor.
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="font-semibold text-foreground">
                Server-Only Keys
              </p>
              <p className="mt-1">
                All Stripe secret keys and webhook signing secrets remain
                strictly on the backend and are never exposed to the client.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
