import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import {
  getStripeWebhookSecret,
  PREMIUM_PLAN_PRICE_USD,
  verifyStripeWebhookSignature,
} from "@/lib/stripe"
import { updateVendorSubscriptionRecord } from "@/lib/subscription-db"

interface StripeEventObject {
  id?: string
  customer?: string
  subscription?: string
  payment_status?: string
  status?: string
  amount_total?: number
  currency?: string
  client_reference_id?: string
  customer_email?: string
  current_period_end?: number
  metadata?: {
    vendorId?: string
    vendorEmail?: string
    vendorName?: string
    plan?: string
  }
}

interface StripeWebhookEvent {
  id?: string
  type?: string
  data?: {
    object?: StripeEventObject
  }
}

export async function POST(request: Request) {
  try {
    const webhookSecret = getStripeWebhookSecret()
    if (!webhookSecret) {
      return NextResponse.json(
        { error: "Stripe webhook secret is not configured." },
        { status: 503 }
      )
    }

    const rawBody = await request.text()
    const signature = request.headers.get("stripe-signature")

    const isValid = verifyStripeWebhookSignature(
      rawBody,
      signature,
      webhookSecret
    )
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature." },
        { status: 400 }
      )
    }

    const event = JSON.parse(rawBody) as StripeWebhookEvent
    const obj = event.data?.object
    if (!event.type || !obj) {
      return NextResponse.json({ received: true })
    }

    const db = await getDb()
    const transactions = db.collection("transactions")

    if (event.type === "checkout.session.completed") {
      if (obj.payment_status !== "paid") {
        return NextResponse.json({ received: true })
      }

      const vendorId = obj.metadata?.vendorId || obj.client_reference_id || ""
      const vendorEmail = obj.metadata?.vendorEmail || obj.customer_email || ""
      const vendorName = obj.metadata?.vendorName || ""
      const amount =
        typeof obj.amount_total === "number"
          ? Math.round(obj.amount_total / 100)
          : PREMIUM_PLAN_PRICE_USD
      const expiresAt = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ).toISOString()

      await transactions.updateOne(
        { sessionId: obj.id },
        {
          $set: {
            sessionId: obj.id,
            stripeEventId: event.id,
            stripeCustomerId: obj.customer || null,
            stripeSubscriptionId: obj.subscription || null,
            vendorId,
            vendorEmail,
            vendorName,
            plan: "Premium",
            amount,
            currency: obj.currency || "usd",
            status: "completed",
            verifiedByWebhook: true,
            paidAt: new Date().toISOString(),
          },
          $setOnInsert: {
            createdAt: new Date().toISOString(),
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
          stripeCustomerId: obj.customer || null,
          stripeSubscriptionId: obj.subscription || null,
          subscriptionExpiresAt: expiresAt,
        }
      )
    } else if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      const nextStatus =
        event.type === "checkout.session.expired" ? "cancelled" : "failed"
      await transactions.updateOne(
        { sessionId: obj.id },
        {
          $set: {
            status: nextStatus,
            stripeEventId: event.id,
            updatedAt: new Date().toISOString(),
          },
        }
      )
    } else if (event.type === "customer.subscription.deleted") {
      const stripeCustomerId = obj.customer || ""
      const stripeSubscriptionId = obj.id || ""
      const userDoc = await db.collection("user").findOne({
        $or: [
          ...(stripeSubscriptionId ? [{ stripeSubscriptionId }] : []),
          ...(stripeCustomerId ? [{ stripeCustomerId }] : []),
        ],
      })

      if (userDoc) {
        await db.collection("user").updateOne(
          { _id: userDoc._id },
          {
            $set: {
              subscriptionPlan: "free",
              subscriptionStatus: "cancelled",
              subscriptionExpiresAt: new Date().toISOString(),
              updatedAt: new Date(),
            },
          }
        )
      }
    } else if (event.type === "customer.subscription.updated") {
      const stripeCustomerId = obj.customer || ""
      const stripeSubscriptionId = obj.id || ""
      const status = obj.status || ""
      const userDoc = await db.collection("user").findOne({
        $or: [
          ...(stripeSubscriptionId ? [{ stripeSubscriptionId }] : []),
          ...(stripeCustomerId ? [{ stripeCustomerId }] : []),
        ],
      })

      if (userDoc) {
        const isStillActive = status === "active" || status === "trialing"
        const periodEnd =
          typeof obj.current_period_end === "number"
            ? new Date(obj.current_period_end * 1000).toISOString()
            : undefined

        await db.collection("user").updateOne(
          { _id: userDoc._id },
          {
            $set: {
              subscriptionPlan: isStillActive ? "premium" : "free",
              subscriptionStatus: isStillActive ? "active" : status || "expired",
              ...(periodEnd ? { subscriptionExpiresAt: periodEnd } : {}),
              updatedAt: new Date(),
            },
          }
        )
      }
    } else if (event.type === "invoice.payment_failed") {
      const stripeCustomerId = obj.customer || ""
      const stripeSubscriptionId = obj.subscription || ""
      const userDoc = await db.collection("user").findOne({
        $or: [
          ...(stripeSubscriptionId ? [{ stripeSubscriptionId }] : []),
          ...(stripeCustomerId ? [{ stripeCustomerId }] : []),
        ],
      })

      if (userDoc) {
        await db.collection("user").updateOne(
          { _id: userDoc._id },
          {
            $set: {
              subscriptionPlan: "free",
              subscriptionStatus: "expired",
              updatedAt: new Date(),
            },
          }
        )
      }
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("POST /api/stripe/webhook error:", error)
    return NextResponse.json(
      { error: "Webhook handler error." },
      { status: 500 }
    )
  }
}
