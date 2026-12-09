import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { FREE_PLAN_SERVICE_LIMIT } from "@/lib/stripe"
import {
  canPublishActiveService,
  countVendorActiveServices,
  getServerSession,
  isSessionUserBlocked,
  isVendorPremiumActive,
  syncVendorSubscriptionExpiry,
} from "@/lib/subscription-db"

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")?.trim() || ""
    const location = searchParams.get("location")?.trim() || ""
    const search = searchParams.get("search")?.trim() || ""
    const minPrice = searchParams.get("minPrice")?.trim() || ""
    const maxPrice = searchParams.get("maxPrice")?.trim() || ""
    const vendorId = searchParams.get("vendorId")?.trim() || ""
    const vendorEmail = searchParams.get("vendorEmail")?.trim() || ""
    const sort = searchParams.get("sort")?.trim() || "newest"
    const page = searchParams.get("page")?.trim() || "1"
    const limit = searchParams.get("limit")?.trim() || "12"

    const db = await getDb()
    const query: Record<string, unknown> = {}

    if (vendorEmail) {
      query.$or = [
        { vendorEmail },
        { vendorEmail: { $exists: false } },
        { vendorEmail: null },
      ]
    } else if (vendorId) {
      query.vendorId = vendorId
    } else {
      // Public listing: only approved and active services
      query.status = "approved"
      query.isActive = { $ne: false }
    }

    if (category && category !== "All Categories") {
      query.category = category
    }

    if (location) {
      query.location = { $regex: escapeRegex(location), $options: "i" }
    }

    if (search) {
      const regex = { $regex: escapeRegex(search), $options: "i" }
      const searchFilter = [{ name: regex }, { description: regex }]
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchFilter }]
        delete query.$or
      } else {
        query.$or = searchFilter
      }
    }

    if (minPrice || maxPrice) {
      const priceFilter: Record<string, number> = {}
      if (minPrice && !Number.isNaN(Number(minPrice))) {
        priceFilter.$gte = Number(minPrice)
      }
      if (maxPrice && !Number.isNaN(Number(maxPrice))) {
        priceFilter.$lte = Number(maxPrice)
      }
      if (Object.keys(priceFilter).length > 0) {
        query.price = priceFilter
      }
    }

    const sortOptions: Record<string, Record<string, 1 | -1>> = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
    }
    const sortBy = sortOptions[sort] || sortOptions.newest

    const pageNum = Math.max(Number.parseInt(page, 10) || 1, 1)
    const limitNum = Math.min(Math.max(Number.parseInt(limit, 10) || 12, 1), 100)

    const collection = db.collection("jobs")
    const [jobs, total] = await Promise.all([
      collection
        .find(query)
        .sort(sortBy)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .toArray(),
      collection.countDocuments(query),
    ])

    const result = jobs.map((doc) => ({
      ...doc,
      _id: doc._id.toString(),
    }))

    return NextResponse.json({
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      result,
    })
  } catch (error) {
    console.error("GET /api/jobs error:", error)
    return NextResponse.json(
      { error: "Failed to load services from database." },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(request.headers)
    if (session?.user && session.user.role !== "vendor" && session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Only vendors can publish wedding services." },
        { status: 403 }
      )
    }

    const body = await request.json()

    const name = typeof body?.name === "string" ? body.name.trim() : ""
    const category =
      typeof body?.category === "string" ? body.category.trim() : ""
    const location =
      typeof body?.location === "string" ? body.location.trim() : ""
    const description =
      typeof body?.description === "string" ? body.description.trim() : ""
    const price = Number(body?.price)

    if (!name || !category || !location || !description || !Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: "Please provide valid required service fields." },
        { status: 400 }
      )
    }

    const images = Array.isArray(body?.images)
      ? body.images.filter((url: unknown): url is string => typeof url === "string")
      : []

    const vendorId = session?.user?.id || (body?.vendorId ? String(body.vendorId) : "")
    const vendorEmail =
      session?.user?.email || (body?.vendorEmail ? String(body.vendorEmail) : "")
    const vendorName =
      session?.user?.name || (body?.vendorName ? String(body.vendorName) : "")
    const isActive = typeof body?.isActive === "boolean" ? body.isActive : true

    const db = await getDb()

    if (session?.user && (await isSessionUserBlocked(db, session))) {
      return NextResponse.json(
        { error: "Your account has been blocked by an administrator." },
        { status: 403 }
      )
    }

    if (isActive && (vendorId || vendorEmail)) {
      const userDoc = await syncVendorSubscriptionExpiry(db, {
        vendorId,
        vendorEmail,
      })
      const isPremium = isVendorPremiumActive(userDoc)
      const activeCount = await countVendorActiveServices(db, {
        vendorId,
        vendorEmail,
      })

      if (!canPublishActiveService(isPremium, activeCount)) {
        return NextResponse.json(
          {
            error: `Free Plan allows up to ${FREE_PLAN_SERVICE_LIMIT} active services. Upgrade to Premium to publish unlimited services.`,
            upgradeRequired: true,
          },
          { status: 403 }
        )
      }
    }

    const newService = {
      name,
      category,
      price,
      location,
      description,
      images,
      status: typeof body?.status === "string" ? body.status : "pending",
      isActive,
      ...(vendorId ? { vendorId } : {}),
      ...(vendorEmail ? { vendorEmail } : {}),
      ...(vendorName ? { vendorName } : {}),
      createdAt: new Date().toISOString(),
    }

    const result = await db.collection("jobs").insertOne(newService)

    return NextResponse.json(
      { ...newService, _id: result.insertedId.toString() },
      { status: 201 }
    )
  } catch (error) {
    console.error("POST /api/jobs error:", error)
    return NextResponse.json(
      { error: "Failed to save service to database." },
      { status: 500 }
    )
  }
}
