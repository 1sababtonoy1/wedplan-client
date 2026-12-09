import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import {
  getServerSession,
  isSessionUserBlocked,
  isUserDocBlocked,
  isVendorPremiumActive,
} from "@/lib/subscription-db"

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
    const role = searchParams.get("role")?.trim().toLowerCase() || ""

    const query: Record<string, unknown> = {}
    if (role && role !== "all") {
      query.role = role
    }
    if (search) {
      const regex = { $regex: escapeRegex(search), $options: "i" }
      query.$or = [
        { name: regex },
        { email: regex },
        { businessName: regex },
      ]
    }

    const docs = await db
      .collection("user")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray()

    const users = docs.map((doc) => {
      const docRole =
        doc.role === "vendor" || doc.role === "admin" ? doc.role : "customer"
      return {
        _id: doc._id.toString(),
        name: typeof doc.name === "string" ? doc.name : "",
        email: typeof doc.email === "string" ? doc.email : "",
        image: typeof doc.image === "string" ? doc.image : "",
        role: docRole,
        businessName:
          typeof doc.businessName === "string" ? doc.businessName : "",
        phone: typeof doc.phone === "string" ? doc.phone : "",
        location: typeof doc.location === "string" ? doc.location : "",
        bio: typeof doc.bio === "string" ? doc.bio : "",
        isPremium:
          docRole === "vendor"
            ? isVendorPremiumActive(doc as Record<string, unknown>)
            : false,
        blocked: isUserDocBlocked(doc as Record<string, unknown>),
        blockedAt: typeof doc.blockedAt === "string" ? doc.blockedAt : null,
        createdAt:
          doc.createdAt instanceof Date
            ? doc.createdAt.toISOString()
            : typeof doc.createdAt === "string"
              ? doc.createdAt
              : null,
      }
    })

    return NextResponse.json(users)
  } catch (error) {
    console.error("GET /api/admin/users error:", error)
    return NextResponse.json(
      { error: "Failed to load registered users." },
      { status: 500 }
    )
  }
}
