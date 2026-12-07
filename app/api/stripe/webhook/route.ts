import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { getDb } from "@/lib/db"
import {
  constructStripeWebhookEvent,
  getStripeWebhookSecret,
  PREMIUM_PLAN_PRICE_USD,
} from "@/lib/stripe"
import { updateVendorSubscriptionRecord } from "@/lib/subscription-db"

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

    if (!signature) {
      return NextResponse.json(
        { error: "Missing Stripe webhook signature." },
        { status: 400 }
      )
    }

    let event: Stripe.Event
    try {
      event = constructStripeWebhookEvent(rawBody, signature, webhookSecret)
    } catch {
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature." },
        { status: 400 }
      )
    }

    const db = await getDb()
    const transactions = db.collection("transactions")

    if (event.type === "checkout.session.completed") {
      const sessionObj = event.data.object as Stripe.Checkout.Session
      if (sessionObj.payment_status !== "paid") {
        return NextResponse.json({ received: true })
      }

      const vendorId =
        sessionObj.metadata?.vendorId || sessionObj.client_reference_id || ""
      const vendorEmail =
        sessionObj.metadata?.vendorEmail || sessionObj.customer_email || ""
      const vendorName = sessionObj.metadata?.vendorName || ""
      const amount =
        typeof sessionObj.amount_total === "number"
          ? Math.round(sessionObj.amount_total / 100)
          : PREMIUM_PLAN_PRICE_USD
      const stripeCustomerId =
        typeof sessionObj.customer === "string" ? sessionObj.customer : null
      const stripeSubscriptionId =
        typeof sessionObj.subscription === "string"
          ? sessionObj.subscription
          : null
      const expiresAt = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ).toISOString()

      await transactions.updateOne(
        { sessionId: sessionObj.id },
        {
          $set: {
            sessionId: sessionObj.id,
            stripeEventId: event.id,
            stripeCustomerId,
            stripeSubscriptionId,
            vendorId,
            vendorEmail,
            vendorName,
            plan: "Premium",
            amount,
            currency: sessionObj.currency || "usd",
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
          stripeCustomerId,
          stripeSubscriptionId,
          subscriptionExpiresAt: expiresAt,
        }
      )
    } else if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      const sessionObj = event.data.object as Stripe.Checkout.Session
      const nextStatus =
        event.type === "checkout.session.expired" ? "cancelled" : "failed"
      await transactions.updateOne(
        { sessionId: sessionObj.id },
        {
          $set: {
            status: nextStatus,
            stripeEventId: event.id,
            updatedAt: new Date().toISOString(),
          },
        }
      )
    } else if (event.type === "customer.subscription.deleted") {
      const subObj = event.data.object as Stripe.Subscription
      const stripeCustomerId =
        typeof subObj.customer === "string" ? subObj.customer : ""
      const stripeSubscriptionId = subObj.id || ""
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
      const subObj = event.data.object as Stripe.Subscription
      const stripeCustomerId =
        typeof subObj.customer === "string" ? subObj.customer : ""
      const stripeSubscriptionId = subObj.id || ""
      const status = subObj.status || ""
      const userDoc = await db.collection("user").findOne({
        $or: [
          ...(stripeSubscriptionId ? [{ stripeSubscriptionId }] : []),
          ...(stripeCustomerId ? [{ stripeCustomerId }] : []),
        ],
      })

      if (userDoc) {
        const isStillActive = status === "active" || status === "trialing"
        const itemPeriodEnd = subObj.items?.data?.[0]?.current_period_end
        const periodEnd =
          typeof itemPeriodEnd === "number"
            ? new Date(itemPeriodEnd * 1000).toISOString()
            : undefined

        await db.collection("user").updateOne(
          { _id: userDoc._id },
          {
            $set: {
              subscriptionPlan: isStillActive ? "premium" : "free",
              subscriptionStatus: isStillActive
                ? "active"
                : status || "expired",
              ...(periodEnd ? { subscriptionExpiresAt: periodEnd } : {}),
              updatedAt: new Date(),
            },
          }
        )
      }
    } else if (event.type === "invoice.payment_failed") {
      const invoiceObj = event.data.object as Stripe.Invoice
      const stripeCustomerId =
        typeof invoiceObj.customer === "string" ? invoiceObj.customer : ""
      const subRef = invoiceObj.parent?.subscription_details?.subscription
      const stripeSubscriptionId =
        typeof subRef === "string" ? subRef : subRef?.id || ""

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
