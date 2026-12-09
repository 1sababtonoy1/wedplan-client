import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/db"
import { getServerSession, isSessionUserBlocked } from "@/lib/subscription-db"

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const customerEmail = searchParams.get("customerEmail")?.trim() || ""
    const vendorEmail = searchParams.get("vendorEmail")?.trim() || ""
    const vendorId = searchParams.get("vendorId")?.trim() || ""

    const db = await getDb()
    const query: Record<string, unknown> = {}

    if (customerEmail) {
      query.customerEmail = {
        $regex: `^${escapeRegex(customerEmail)}$`,
        $options: "i",
      }
    }

    if (vendorEmail || vendorId) {
      const vendorJobConditions: Record<string, unknown>[] = []
      if (vendorEmail) {
        vendorJobConditions.push({
          vendorEmail: { $regex: `^${escapeRegex(vendorEmail)}$`, $options: "i" },
        })
      }
      if (vendorId) {
        vendorJobConditions.push({ vendorId })
      }

      // Find services owned by this vendor so legacy bookings matched by serviceId are also included
      const vendorJobs = await db
        .collection("jobs")
        .find({ $or: vendorJobConditions }, { projection: { _id: 1 } })
        .toArray()
      const ownedServiceIds = vendorJobs.map((job) => job._id.toString())

      const bookingVendorConditions: Record<string, unknown>[] = []
      if (vendorEmail) {
        bookingVendorConditions.push({
          vendorEmail: { $regex: `^${escapeRegex(vendorEmail)}$`, $options: "i" },
        })
      }
      if (vendorId) {
        bookingVendorConditions.push({ vendorId })
      }
      if (ownedServiceIds.length > 0) {
        bookingVendorConditions.push({ serviceId: { $in: ownedServiceIds } })
      }

      query.$or = bookingVendorConditions
    }

    const bookings = await db
      .collection("bookings")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray()

    const formatted = bookings.map((doc) => ({
      ...doc,
      _id: doc._id.toString(),
    }))

    return NextResponse.json(formatted)
  } catch (error) {
    console.error("GET /api/bookings error:", error)
    return NextResponse.json(
      { error: "Failed to load bookings." },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(request.headers)
    if (!session?.user) {
      return NextResponse.json(
        { error: "Please sign in to send a booking request." },
        { status: 401 }
      )
    }

    const db = await getDb()
    if (await isSessionUserBlocked(db, session)) {
      return NextResponse.json(
        { error: "Your account has been blocked by an administrator." },
        { status: 403 }
      )
    }

    const body = await request.json()

    const serviceId =
      typeof body?.serviceId === "string" ? body.serviceId.trim() : ""
    const serviceName =
      typeof body?.serviceName === "string" ? body.serviceName.trim() : ""
    const eventDate =
      typeof body?.eventDate === "string" ? body.eventDate.trim() : ""
    const eventLocation =
      typeof body?.eventLocation === "string" ? body.eventLocation.trim() : ""
    const customerEmail =
      typeof body?.customerEmail === "string" ? body.customerEmail.trim() : ""

    if (!serviceId || !serviceName || !eventDate || !eventLocation || !customerEmail) {
      return NextResponse.json(
        { error: "Please fill in event date, event location, and sign in first." },
        { status: 400 }
      )
    }

    // Authoritatively resolve vendor info from the service record when available
    let vendorName =
      typeof body?.vendorName === "string" && body.vendorName.trim()
        ? body.vendorName.trim()
        : ""
    let vendorEmail =
      typeof body?.vendorEmail === "string" ? body.vendorEmail.trim() : ""
    let vendorId =
      typeof body?.vendorId === "string" ? body.vendorId.trim() : ""

    if (ObjectId.isValid(serviceId)) {
      const job = await db
        .collection("jobs")
        .findOne({ _id: new ObjectId(serviceId) })
      if (job) {
        if (!vendorEmail && typeof job.vendorEmail === "string") {
          vendorEmail = job.vendorEmail.trim()
        }
        if (!vendorId && typeof job.vendorId === "string") {
          vendorId = job.vendorId.trim()
        }
        if (!vendorName && typeof job.vendorName === "string") {
          vendorName = job.vendorName.trim()
        }
      }
    }

    const newBooking = {
      serviceId,
      serviceName,
      serviceCategory:
        typeof body?.serviceCategory === "string" ? body.serviceCategory : "",
      servicePrice: Number(body?.servicePrice) || 0,
      serviceImage:
        typeof body?.serviceImage === "string" ? body.serviceImage : "",
      vendorName: vendorName || "WedPlan Verified Vendor",
      vendorEmail,
      vendorId,
      customerId:
        typeof body?.customerId === "string" ? body.customerId : "",
      customerName:
        typeof body?.customerName === "string" ? body.customerName : "",
      customerEmail,
      eventDate,
      eventLocation,
      message: typeof body?.message === "string" ? body.message.trim() : "",
      status: "pending",
      createdAt: new Date().toISOString(),
    }

    const result = await db.collection("bookings").insertOne(newBooking)

    return NextResponse.json(
      { ...newBooking, _id: result.insertedId.toString() },
      { status: 201 }
    )
  } catch (error) {
    console.error("POST /api/bookings error:", error)
    return NextResponse.json(
      { error: "Failed to submit booking request." },
      { status: 500 }
    )
  }
}
