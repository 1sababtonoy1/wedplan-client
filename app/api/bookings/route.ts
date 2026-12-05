import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const customerEmail = searchParams.get("customerEmail")
    const vendorEmail = searchParams.get("vendorEmail")

    const query: Record<string, string> = {}
    if (customerEmail) query.customerEmail = customerEmail
    if (vendorEmail) query.vendorEmail = vendorEmail

    const db = await getDb()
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

    const newBooking = {
      serviceId,
      serviceName,
      serviceCategory:
        typeof body?.serviceCategory === "string" ? body.serviceCategory : "",
      servicePrice: Number(body?.servicePrice) || 0,
      serviceImage:
        typeof body?.serviceImage === "string" ? body.serviceImage : "",
      vendorName:
        typeof body?.vendorName === "string" && body.vendorName.trim()
          ? body.vendorName.trim()
          : "WedPlan Verified Vendor",
      vendorEmail:
        typeof body?.vendorEmail === "string" ? body.vendorEmail : "",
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

    const db = await getDb()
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
