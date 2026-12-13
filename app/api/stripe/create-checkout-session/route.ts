import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import {
  createStripeCheckoutSession,
  isStripeConfigured,
  PREMIUM_PLAN_PRICE_USD,
} from "@/lib/stripe"
import {
  getServerSession,
  isSessionUserBlocked,
  isVendorPremiumActive,
  syncVendorSubscriptionExpiry,
} from "@/lib/subscription-db"

export async function POST(request: Request) {
  try {
    const session = await getServerSession(request.headers)
    if (!session?.user) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 })
    }

    if (session.user.role !== "vendor") {
      return NextResponse.json(
        { error: "Only vendor accounts can upgrade to Premium." },
        { status: 403 }
      )
    }

    const vendorId = session.user.id
    const vendorEmail = session.user.email
    const vendorName = session.user.name || ""

    const db = await getDb()
    if (await isSessionUserBlocked(db, session)) {
      return NextResponse.json(
        { error: "Your account has been blocked by an administrator." },
        { status: 403 }
      )
    }
    const userDoc = await syncVendorSubscriptionExpiry(db, {
      vendorId,
      vendorEmail,
    })

    if (isVendorPremiumActive(userDoc)) {
      return NextResponse.json(
        { error: "Your Premium Vendor subscription is already active." },
        { status: 400 }
      )
    }

    if (!isStripeConfigured()) {
      return NextResponse.json(
        {
          configured: false,
          setupRequired: true,
          error:
            "Stripe is not configured yet. Add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET to your environment variables to enable Test Mode checkout.",
        },
        { status: 503 }
      )
    }

    const reqUrl = new URL(request.url)
    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      process.env.BETTER_AUTH_URL?.trim() ||
      reqUrl.origin

    const checkoutSession = await createStripeCheckoutSession({
      vendorId,
      vendorEmail,
      vendorName,
      origin,
    })

    // Record checkout as pending until a verified Stripe webhook or status check confirms payment.
    await db.collection("transactions").insertOne({
      key: `session:${checkoutSession.id}`,
      sessionId: checkoutSession.id,
      userId: vendorId,
      vendorId,
      vendorEmail,
      vendorName,
      plan: "Premium",
      amount: PREMIUM_PLAN_PRICE_USD,
      currency: "usd",
      status: "pending",
      createdAt: new Date().toISOString(),
    })

    return NextResponse.json({
      configured: true,
      url: checkoutSession.url,
    })
  } catch (error) {
    console.error("POST /api/stripe/create-checkout-session error:", error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to initialize Stripe Checkout.",
      },
      { status: 500 }
    )
  }
}
