import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const vendorEmail = searchParams.get("vendorEmail")

    const db = await getDb()
    const query = vendorEmail
      ? {
          $or: [
            { vendorEmail },
            { vendorEmail: { $exists: false } },
            { vendorEmail: null },
          ],
        }
      : {}

    const jobs = await db
      .collection("jobs")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray()

    const formatted = jobs.map((doc) => ({
      ...doc,
      _id: doc._id.toString(),
    }))

    return NextResponse.json(formatted)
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

    const newService = {
      name,
      category,
      price,
      location,
      description,
      images,
      status: typeof body?.status === "string" ? body.status : "pending",
      isActive: typeof body?.isActive === "boolean" ? body.isActive : true,
      ...(body?.vendorId ? { vendorId: String(body.vendorId) } : {}),
      ...(body?.vendorEmail ? { vendorEmail: String(body.vendorEmail) } : {}),
      ...(body?.vendorName ? { vendorName: String(body.vendorName) } : {}),
      createdAt: new Date().toISOString(),
    }

    const db = await getDb()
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
