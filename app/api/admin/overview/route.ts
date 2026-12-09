import { NextResponse } from "next/server"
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

    const usersCol = db.collection("user")
    const jobsCol = db.collection("jobs")
    const txCol = db.collection("transactions")

    const [
      totalUsers,
      totalVendors,
      totalCustomers,
      totalServices,
      pendingServices,
      totalTransactions,
      revenueAgg,
    ] = await Promise.all([
      usersCol.countDocuments({}),
      usersCol.countDocuments({ role: "vendor" }),
      usersCol.countDocuments({ role: "customer" }),
      jobsCol.countDocuments({}),
      jobsCol.countDocuments({ status: "pending" }),
      txCol.countDocuments({}),
      txCol
        .aggregate<{ total: number }>([
          { $match: { status: "completed", verifiedByWebhook: true } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
        .toArray(),
    ])

    const verifiedRevenue = revenueAgg[0]?.total ?? 0

    return NextResponse.json({
      totalUsers,
      totalVendors,
      totalCustomers,
      totalServices,
      pendingServices,
      totalTransactions,
      verifiedRevenue,
    })
  } catch (error) {
    console.error("GET /api/admin/overview error:", error)
    return NextResponse.json(
      { error: "Failed to load admin overview metrics." },
      { status: 500 }
    )
  }
}
