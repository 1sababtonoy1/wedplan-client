import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { PREMIUM_PLAN_PRICE_USD } from "@/lib/stripe"
import {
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

    // Read-only lookup scoped strictly to the authenticated vendor (never mutates subscription state)
    const tx = await db.collection("transactions").findOne({
      sessionId,
      $or: [{ vendorEmail }, ...(vendorId ? [{ vendorId }] : [])],
    })

    if (!tx) {
      return NextResponse.json(
        { error: "Checkout transaction not found for your vendor account." },
        { status: 404 }
      )
    }

    const userDoc = await syncVendorSubscriptionExpiry(db, {
      vendorId,
      vendorEmail,
    })

    return NextResponse.json({
      plan: typeof tx.plan === "string" ? tx.plan : "Premium",
      amount:
        typeof tx.amount === "number" ? tx.amount : PREMIUM_PLAN_PRICE_USD,
      currency: typeof tx.currency === "string" ? tx.currency : "usd",
      status: typeof tx.status === "string" ? tx.status : "pending",
      verifiedByWebhook: Boolean(tx.verifiedByWebhook),
      isPremiumActive: isVendorPremiumActive(userDoc),
      createdAt:
        typeof tx.createdAt === "string"
          ? tx.createdAt
          : new Date().toISOString(),
      paidAt: typeof tx.paidAt === "string" ? tx.paidAt : undefined,
    })
  } catch (error) {
    console.error("GET /api/stripe/session-status error:", error)
    return NextResponse.json(
      { error: "Failed to check payment status." },
      { status: 500 }
    )
  }
}
