import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import {
  cancelStripeSubscription,
  isStripeConfigured,
  PREMIUM_PLAN_PRICE_USD,
} from "@/lib/stripe"
import {
  findVendorUserDoc,
  getServerSession,
  isVendorPremiumActive,
  updateVendorSubscriptionRecord,
} from "@/lib/subscription-db"

export async function POST(request: Request) {
  try {
    const session = await getServerSession(request.headers)
    if (!session?.user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 })
    }

    if (session.user.role !== "vendor") {
      return NextResponse.json(
        { error: "Only vendors can cancel a vendor subscription." },
        { status: 403 }
      )
    }

    const identity = {
      vendorId: session.user.id,
      vendorEmail: session.user.email,
    }

    const db = await getDb()
    const userDoc = await findVendorUserDoc(db, identity)
    if (!isVendorPremiumActive(userDoc)) {
      return NextResponse.json(
        { error: "No active Premium subscription found to cancel." },
        { status: 400 }
      )
    }

    const stripeSubId =
      typeof userDoc?.stripeSubscriptionId === "string"
        ? userDoc.stripeSubscriptionId
        : ""

    if (stripeSubId && isStripeConfigured()) {
      await cancelStripeSubscription(stripeSubId)
    }

    await updateVendorSubscriptionRecord(db, identity, {
      subscriptionPlan: "free",
      subscriptionStatus: "cancelled",
      subscriptionExpiresAt: new Date().toISOString(),
    })

    await db.collection("transactions").insertOne({
      vendorId: session.user.id,
      vendorEmail: session.user.email,
      vendorName: session.user.name || "",
      plan: "Premium",
      amount: PREMIUM_PLAN_PRICE_USD,
      currency: "usd",
      status: "cancelled",
      createdAt: new Date().toISOString(),
    })

    return NextResponse.json({
      plan: "free",
      status: "cancelled",
      message: "Your Premium subscription has been cancelled.",
    })
  } catch (error) {
    console.error("POST /api/vendor/subscription/cancel error:", error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to cancel subscription.",
      },
      { status: 500 }
    )
  }
}
