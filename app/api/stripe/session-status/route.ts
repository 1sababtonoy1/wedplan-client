import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import {
  isStripeConfigured,
  PREMIUM_PLAN_PRICE_USD,
  retrieveStripeCheckoutSession,
} from "@/lib/stripe"
import {
  getServerSession,
  isVendorPremiumActive,
  syncVendorSubscriptionExpiry,
  updateVendorSubscriptionRecord,
} from "@/lib/subscription-db"

export async function GET(request: Request) {
  try {
    const session = await getServerSession(request.headers)
    if (!session?.user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      )
    }

    if (session.user.role !== "vendor") {
      return NextResponse.json(
        { error: "Only vendors can view checkout verification status." },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get("session_id")?.trim()
    if (!sessionId) {
      return NextResponse.json(
        { error: "Missing checkout session ID." },
        { status: 400 }
      )
    }

    const vendorId = session.user.id
    const vendorEmail = session.user.email
    const db = await getDb()

    // Look up transaction strictly scoped to the authenticated vendor
    let tx = await db.collection("transactions").findOne({
      $and: [
        { $or: [{ sessionId }, { key: `session:${sessionId}` }] },
        {
          $or: [
            { vendorEmail },
            { email: vendorEmail },
            ...(vendorId ? [{ vendorId }, { userId: vendorId }] : []),
          ],
        },
      ],
    })

    if (!tx) {
      return NextResponse.json(
        { error: "Checkout transaction not found for your vendor account." },
        { status: 404 }
      )
    }

    // If webhook hasn't arrived yet (e.g. local dev without `stripe listen`),
    // verify directly with Stripe's server API using our secret key — never trust client query flags.
    if (tx.status === "pending" && isStripeConfigured()) {
      try {
        const stripeSession = await retrieveStripeCheckoutSession(sessionId)
        const ownerMatches =
          stripeSession.metadata?.vendorId === vendorId ||
          stripeSession.metadata?.userId === vendorId ||
          stripeSession.client_reference_id === vendorId ||
          (typeof stripeSession.metadata?.vendorEmail === "string" &&
            stripeSession.metadata.vendorEmail.toLowerCase() ===
              vendorEmail.toLowerCase()) ||
          (typeof stripeSession.customer_email === "string" &&
            stripeSession.customer_email.toLowerCase() ===
              vendorEmail.toLowerCase())

        if (
          ownerMatches &&
          stripeSession.status === "complete" &&
          stripeSession.payment_status === "paid"
        ) {
          const amount =
            typeof stripeSession.amount_total === "number"
              ? Math.round(stripeSession.amount_total / 100)
              : PREMIUM_PLAN_PRICE_USD
          const stripeCustomerId =
            typeof stripeSession.customer === "string"
              ? stripeSession.customer
              : null
          const stripeSubscriptionId =
            typeof stripeSession.subscription === "string"
              ? stripeSession.subscription
              : null
          const expiresAt = new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
          ).toISOString()
          const paidAt = new Date().toISOString()

          await db.collection("transactions").updateOne(
            { _id: tx._id },
            {
              $set: {
                stripeCustomerId,
                stripeSubscriptionId,
                amount,
                currency: stripeSession.currency || "usd",
                status: "completed",
                verifiedByWebhook: true,
                verifiedByStripeApi: true,
                paidAt,
              },
            }
          )

          await updateVendorSubscriptionRecord(
            db,
            { vendorId, vendorEmail },
            {
              subscriptionPlan: "premium",
              subscriptionStatus: "active",
              stripeCustomerId,
              stripeSubscriptionId,
              subscriptionExpiresAt: expiresAt,
            }
          )

          tx = {
            ...tx,
            amount,
            currency: stripeSession.currency || "usd",
            status: "completed",
            verifiedByWebhook: true,
            paidAt,
          }
        } else if (ownerMatches && stripeSession.status === "expired") {
          await db.collection("transactions").updateOne(
            { _id: tx._id },
            { $set: { status: "expired", updatedAt: new Date().toISOString() } }
          )
          tx = { ...tx, status: "expired" }
        }
      } catch (stripeErr) {
        console.error(
          "Stripe checkout session verification error:",
          stripeErr
        )
      }
    }

    const userDoc = await syncVendorSubscriptionExpiry(db, {
      vendorId,
      vendorEmail,
    })

    return NextResponse.json({
      sessionId,
      plan: typeof tx.plan === "string" ? tx.plan : "Premium",
      amount:
        typeof tx.amount === "number" ? tx.amount : PREMIUM_PLAN_PRICE_USD,
      currency: typeof tx.currency === "string" ? tx.currency : "usd",
      status: typeof tx.status === "string" ? tx.status : "pending",
      verifiedByWebhook: Boolean(tx.verifiedByWebhook),
      isPremiumActive: isVendorPremiumActive(userDoc),
      createdAt:
        tx.createdAt instanceof Date
          ? tx.createdAt.toISOString()
          : typeof tx.createdAt === "string"
            ? tx.createdAt
            : new Date().toISOString(),
      paidAt:
        tx.paidAt instanceof Date
          ? tx.paidAt.toISOString()
          : typeof tx.paidAt === "string"
            ? tx.paidAt
            : null,
    })
  } catch (error) {
    console.error("GET /api/stripe/session-status error:", error)
    return NextResponse.json(
      { error: "Failed to check payment status." },
      { status: 500 }
    )
  }
}
