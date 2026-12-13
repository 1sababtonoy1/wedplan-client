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
    const vendorName = session.user.name || ""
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

    let userDoc = await syncVendorSubscriptionExpiry(db, {
      vendorId,
      vendorEmail,
    })

    // Reconcile directly with Stripe's server API if:
    // - Express created the session without pre-inserting a transaction row (tx === null), OR
    // - The transaction is still pending, OR
    // - The transaction is completed but the user document isn't marked Premium yet.
    const needsStripeVerification =
      !tx ||
      tx.status === "pending" ||
      (tx.status === "completed" && !isVendorPremiumActive(userDoc))

    if (needsStripeVerification && isStripeConfigured()) {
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

        if (!ownerMatches) {
          return NextResponse.json(
            { error: "Checkout session not found for your vendor account." },
            { status: 404 }
          )
        }

        const amount =
          typeof stripeSession.amount_total === "number"
            ? Math.round(stripeSession.amount_total / 100)
            : PREMIUM_PLAN_PRICE_USD

        if (
          stripeSession.status === "complete" &&
          stripeSession.payment_status === "paid"
        ) {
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
          const createdAt = tx?.createdAt ?? paidAt

          await db.collection("transactions").updateOne(
            { key: `session:${sessionId}` },
            {
              $set: {
                sessionId,
                userId: vendorId,
                vendorId,
                vendorEmail,
                vendorName,
                email: stripeSession.customer_details?.email || vendorEmail,
                plan: "Premium",
                amount,
                currency: stripeSession.currency || "usd",
                status: "completed",
                verifiedByWebhook: Boolean(tx?.verifiedByWebhook),
                verifiedByStripeApi: true,
                stripeCustomerId,
                stripeSubscriptionId,
                paidAt,
              },
              $setOnInsert: {
                key: `session:${sessionId}`,
                createdAt,
              },
            },
            { upsert: true }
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

          userDoc = await syncVendorSubscriptionExpiry(db, {
            vendorId,
            vendorEmail,
          })

          tx = {
            ...(tx ?? {}),
            _id: tx?._id ?? (sessionId as never),
            plan: "Premium",
            amount,
            currency: stripeSession.currency || "usd",
            status: "completed",
            verifiedByWebhook: Boolean(tx?.verifiedByWebhook),
            verifiedByStripeApi: true,
            createdAt,
            paidAt,
          }
        } else if (stripeSession.status === "expired") {
          if (tx) {
            await db.collection("transactions").updateOne(
              { _id: tx._id },
              { $set: { status: "expired", updatedAt: new Date().toISOString() } }
            )
          }
          return NextResponse.json({
            sessionId,
            plan: "Premium",
            amount,
            currency: stripeSession.currency || "usd",
            status: "expired",
            verifiedByWebhook: false,
            verifiedByStripeApi: true,
            isPremiumActive: isVendorPremiumActive(userDoc),
            createdAt: new Date(
              (stripeSession.created || Math.floor(Date.now() / 1000)) * 1000
            ).toISOString(),
            paidAt: null,
          })
        } else {
          return NextResponse.json({
            sessionId,
            plan: "Premium",
            amount,
            currency: stripeSession.currency || "usd",
            status: "pending",
            verifiedByWebhook: false,
            verifiedByStripeApi: false,
            isPremiumActive: isVendorPremiumActive(userDoc),
            createdAt: new Date(
              (stripeSession.created || Math.floor(Date.now() / 1000)) * 1000
            ).toISOString(),
            paidAt: null,
          })
        }
      } catch (stripeErr) {
        console.error(
          "Stripe checkout session verification error:",
          stripeErr
        )
        if (!tx) {
          return NextResponse.json(
            { error: "Unable to retrieve checkout session from Stripe." },
            { status: 502 }
          )
        }
      }
    }

    if (!tx) {
      return NextResponse.json(
        { error: "Checkout transaction not found for your vendor account." },
        { status: 404 }
      )
    }

    return NextResponse.json({
      sessionId,
      plan: typeof tx.plan === "string" ? tx.plan : "Premium",
      amount:
        typeof tx.amount === "number" ? tx.amount : PREMIUM_PLAN_PRICE_USD,
      currency: typeof tx.currency === "string" ? tx.currency : "usd",
      status: typeof tx.status === "string" ? tx.status : "pending",
      verifiedByWebhook: Boolean(tx.verifiedByWebhook),
      verifiedByStripeApi: Boolean(tx.verifiedByStripeApi),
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
