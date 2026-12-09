import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/db"
import { getServerSession, isSessionUserBlocked } from "@/lib/subscription-db"

const ALLOWED_STATUSES = new Set(["accepted", "rejected", "cancelled"])

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(request.headers)
    if (!session?.user) {
      return NextResponse.json(
        { error: "Authentication required." },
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
    const { id } = await params
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 })
    }

    const body = await request.json()
    const nextStatus =
      typeof body?.status === "string" ? body.status.trim().toLowerCase() : ""
    const customerEmail =
      typeof body?.customerEmail === "string" ? body.customerEmail.trim() : ""
    const vendorEmail =
      typeof body?.vendorEmail === "string" ? body.vendorEmail.trim() : ""
    const vendorId =
      typeof body?.vendorId === "string" ? body.vendorId.trim() : ""

    if (!ALLOWED_STATUSES.has(nextStatus)) {
      return NextResponse.json(
        { error: "Unsupported booking status update." },
        { status: 400 }
      )
    }

    const existing = await db
      .collection("bookings")
      .findOne({ _id: new ObjectId(id) })

    if (!existing) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 })
    }

    if ((existing.status || "pending").toLowerCase() !== "pending") {
      return NextResponse.json(
        { error: "Pending requests can only be updated once." },
        { status: 400 }
      )
    }

    if (nextStatus === "cancelled") {
      if (
        customerEmail &&
        existing.customerEmail?.toLowerCase() !== customerEmail.toLowerCase()
      ) {
        return NextResponse.json(
          { error: "You cannot cancel another customer's booking." },
          { status: 403 }
        )
      }
    }

    if (nextStatus === "accepted" || nextStatus === "rejected") {
      if (vendorEmail || vendorId) {
        let isOwner =
          (!!vendorEmail &&
            typeof existing.vendorEmail === "string" &&
            existing.vendorEmail.toLowerCase() === vendorEmail.toLowerCase()) ||
          (!!vendorId && existing.vendorId === vendorId)

        if (!isOwner && typeof existing.serviceId === "string" && ObjectId.isValid(existing.serviceId)) {
          const job = await db
            .collection("jobs")
            .findOne({ _id: new ObjectId(existing.serviceId) })
          if (job) {
            isOwner =
              (!!vendorEmail &&
                typeof job.vendorEmail === "string" &&
                job.vendorEmail.toLowerCase() === vendorEmail.toLowerCase()) ||
              (!!vendorId && job.vendorId === vendorId)
          }
        }

        if (!isOwner) {
          return NextResponse.json(
            { error: "You can only respond to booking requests for your own services." },
            { status: 403 }
          )
        }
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
