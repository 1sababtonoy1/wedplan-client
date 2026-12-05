import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/db"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 })
    }

    const body = await request.json()
    const nextStatus = typeof body?.status === "string" ? body.status : ""
    const customerEmail =
      typeof body?.customerEmail === "string" ? body.customerEmail : ""

    const db = await getDb()
    const existing = await db
      .collection("bookings")
      .findOne({ _id: new ObjectId(id) })

    if (!existing) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 })
    }

    if (nextStatus === "cancelled") {
      if (customerEmail && existing.customerEmail !== customerEmail) {
        return NextResponse.json(
          { error: "You cannot cancel another customer's booking." },
          { status: 403 }
        )
      }
      if (existing.status !== "pending") {
        return NextResponse.json(
          { error: "Only pending booking requests can be cancelled." },
          { status: 400 }
        )
      }
    }

    const updated = await db.collection("bookings").findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { status: nextStatus, updatedAt: new Date().toISOString() } },
      { returnDocument: "after" }
    )

    return NextResponse.json({
      ...updated,
      _id: updated?._id.toString(),
    })
  } catch (error) {
    console.error("PATCH /api/bookings/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update booking." },
      { status: 500 }
    )
  }
}
