import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/db"
import { getServerSession, isSessionUserBlocked } from "@/lib/subscription-db"

export async function GET(request: Request) {
  try {
    const session = await getServerSession(request.headers)
    if (!session?.user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      )
    }
    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      )
    }

    const db = await getDb()
    if (await isSessionUserBlocked(db, session)) {
      return NextResponse.json(
        { error: "Your account has been blocked by an administrator." },
        { status: 403 }
      )
    }

    // Read-only audit log of Stripe Checkout payments — no write/mutation endpoints exist here.
    const txDocs = await db
      .collection("transactions")
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray()

    const userIds = Array.from(
      new Set(
        txDocs
          .map((t) =>
            typeof t.userId === "string"
              ? t.userId
              : typeof t.vendorId === "string"
                ? t.vendorId
                : ""
          )
          .filter(Boolean)
      )
    )
    const emails = Array.from(
      new Set(
        txDocs
          .map((t) =>
            typeof t.vendorEmail === "string"
              ? t.vendorEmail
              : typeof t.email === "string"
                ? t.email
                : ""
          )
          .filter(Boolean)
      )
    )

    const userLookupFilters: Record<string, unknown>[] = []
    if (userIds.length > 0) {
      const objectIds = userIds
        .filter((id) => ObjectId.isValid(id))
        .map((id) => new ObjectId(id))
      if (objectIds.length > 0) {
        userLookupFilters.push({ _id: { $in: objectIds } })
      }
      userLookupFilters.push({ id: { $in: userIds } })
    }
    if (emails.length > 0) {
      userLookupFilters.push({ email: { $in: emails } })
    }

    const userDocs =
      userLookupFilters.length > 0
        ? await db
            .collection("user")
            .find(
              { $or: userLookupFilters },
              { projection: { name: 1, email: 1, businessName: 1 } }
            )
            .toArray()
        : []

    const userById = new Map<string, { name: string; email: string }>()
    const userByEmail = new Map<string, { name: string; email: string }>()
    for (const u of userDocs) {
      const displayName =
        (typeof u.businessName === "string" && u.businessName.trim()) ||
        (typeof u.name === "string" ? u.name.trim() : "") ||
        "Vendor"
      const email = typeof u.email === "string" ? u.email : ""
      const info = { name: displayName, email }
      userById.set(u._id.toString(), info)
      if (typeof u.id === "string") userById.set(u.id, info)
      if (email) userByEmail.set(email.toLowerCase(), info)
    }

    const formatted = txDocs.map((doc) => {
      const uid =
        typeof doc.userId === "string"
          ? doc.userId
          : typeof doc.vendorId === "string"
            ? doc.vendorId
            : ""
      const rawEmail =
        (typeof doc.vendorEmail === "string" && doc.vendorEmail) ||
        (typeof doc.email === "string" && doc.email) ||
        ""
      const matched =
        (uid && userById.get(uid)) ||
        (rawEmail && userByEmail.get(rawEmail.toLowerCase())) ||
        null

      return {
        _id: doc._id.toString(),
        vendorName:
          (typeof doc.vendorName === "string" && doc.vendorName.trim()) ||
          matched?.name ||
          "WedPlan Vendor",
        vendorEmail: rawEmail || matched?.email || "—",
        plan: typeof doc.plan === "string" ? doc.plan : "Premium",
        amount: typeof doc.amount === "number" ? doc.amount : 29,
        currency: typeof doc.currency === "string" ? doc.currency : "usd",
        status: typeof doc.status === "string" ? doc.status : "pending",
        verifiedByWebhook: Boolean(doc.verifiedByWebhook),
        createdAt:
          doc.createdAt instanceof Date
            ? doc.createdAt.toISOString()
            : typeof doc.createdAt === "string"
              ? doc.createdAt
              : new Date().toISOString(),
        paidAt:
          doc.paidAt instanceof Date
            ? doc.paidAt.toISOString()
            : typeof doc.paidAt === "string"
              ? doc.paidAt
              : null,
      }
    })

    return NextResponse.json(formatted)
  } catch (error) {
    console.error("GET /api/admin/transactions error:", error)
    return NextResponse.json(
      { error: "Failed to load platform transactions." },
      { status: 500 }
    )
  }
}
