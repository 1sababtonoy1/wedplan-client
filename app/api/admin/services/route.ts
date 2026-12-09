import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { getServerSession, isSessionUserBlocked } from "@/lib/subscription-db"

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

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

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")?.trim() || ""
    const status = searchParams.get("status")?.trim().toLowerCase() || ""
    const category = searchParams.get("category")?.trim() || ""

    const query: Record<string, unknown> = {}
    if (status && status !== "all") {
      query.status = status
    }
    if (category && category !== "All Categories") {
      query.category = category
    }
    if (search) {
      const regex = { $regex: escapeRegex(search), $options: "i" }
      query.$or = [
        { name: regex },
        { location: regex },
        { vendorName: regex },
        { vendorEmail: regex },
      ]
    }

    const docs = await db
      .collection("jobs")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray()

    const services = docs.map((doc) => ({
      ...doc,
      _id: doc._id.toString(),
    }))

    return NextResponse.json(services)
  } catch (error) {
    console.error("GET /api/admin/services error:", error)
    return NextResponse.json(
      { error: "Failed to load submitted services." },
      { status: 500 }
    )
  }
}
