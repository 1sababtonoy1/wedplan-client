import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { FREE_PLAN_SERVICE_LIMIT, isStripeConfigured } from "@/lib/stripe"
import {
  canPublishActiveService,
  countVendorActiveServices,
  getServerSession,
  isVendorPremiumActive,
  syncVendorSubscriptionExpiry,
} from "@/lib/subscription-db"

export async function GET(request: Request) {
  try {
    const session = await getServerSession(request.headers)
    if (!session?.user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 })
    }

    if (session.user.role !== "vendor") {
      return NextResponse.json(
        { error: "Subscription management is only available for vendors." },
        { status: 403 }
      )
    }

    const vendorId = session.user.id
    const vendorEmail = session.user.email

    const db = await getDb()
    const userDoc = await syncVendorSubscriptionExpiry(db, {
      vendorId,
      vendorEmail,
    })

    const isPremium = isVendorPremiumActive(userDoc)
    const activeServicesCount = await countVendorActiveServices(db, {
      vendorId,
      vendorEmail,
    })

    const txDocs = await db
      .collection("transactions")
      .find({
        $or: [{ vendorEmail }, ...(vendorId ? [{ vendorId }] : [])],
      })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray()

    // Return sanitized transaction history without exposing internal Stripe IDs
    const transactions = txDocs.map((doc) => ({
      _id: doc._id.toString(),
      sessionId: typeof doc.sessionId === "string" ? doc.sessionId : undefined,
      plan: typeof doc.plan === "string" ? doc.plan : "Premium",
      amount: typeof doc.amount === "number" ? doc.amount : 29,
      currency: typeof doc.currency === "string" ? doc.currency : "usd",
      status: typeof doc.status === "string" ? doc.status : "pending",
      createdAt:
        typeof doc.createdAt === "string"
          ? doc.createdAt
          : new Date().toISOString(),
      paidAt: typeof doc.paidAt === "string" ? doc.paidAt : undefined,
    }))

    return NextResponse.json({
      plan: isPremium ? "premium" : "free",
      status:
        typeof userDoc?.subscriptionStatus === "string"
          ? userDoc.subscriptionStatus
          : "inactive",
      isPremium,
      activeServicesCount,
      freeLimit: FREE_PLAN_SERVICE_LIMIT,
      canPublishMoreServices: canPublishActiveService(
        isPremium,
        activeServicesCount
      ),
      stripeConfigured: isStripeConfigured(),
      subscriptionExpiresAt:
        typeof userDoc?.subscriptionExpiresAt === "string"
          ? userDoc.subscriptionExpiresAt
          : null,
      transactions,
    })
  } catch (error) {
    console.error("GET /api/vendor/subscription error:", error)
    return NextResponse.json(
      { error: "Failed to load vendor subscription status." },
      { status: 500 }
    )
  }
}
