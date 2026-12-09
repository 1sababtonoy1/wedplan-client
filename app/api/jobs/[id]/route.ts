import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid service ID." }, { status: 400 })
    }

    const db = await getDb()
    const doc = await db.collection("jobs").findOne({ _id: new ObjectId(id) })

    if (!doc) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 })
    }

    const isPubliclyVisible =
      (doc.status || "").toLowerCase() === "approved" && doc.isActive !== false

    if (!isPubliclyVisible) {
      const session = await getServerSession(request.headers)
      const isAdmin = session?.user?.role === "admin"
      const isOwner =
        Boolean(session?.user) &&
        ((doc.vendorId && doc.vendorId === session?.user?.id) ||
          (doc.vendorEmail &&
            session?.user?.email &&
            doc.vendorEmail.toLowerCase() === session.user.email.toLowerCase()))

      if (!isAdmin && !isOwner) {
        return NextResponse.json(
          { error: "Service not found." },
          { status: 404 }
        )
      }
    }

    return NextResponse.json({ ...doc, _id: doc._id.toString() })
  } catch (error) {
    console.error("GET /api/jobs/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to load service details." },
      { status: 500 }
    )
  }
}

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
      return NextResponse.json({ error: "Invalid service ID." }, { status: 400 })
    }

    const existing = await db
      .collection("jobs")
      .findOne({ _id: new ObjectId(id) })
    if (!existing) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 })
    }

    const isAdmin = session.user.role === "admin"
    const isOwner =
      session.user.role === "vendor" &&
      ((existing.vendorId && existing.vendorId === session.user.id) ||
        (existing.vendorEmail &&
          session.user.email &&
          existing.vendorEmail.toLowerCase() ===
            session.user.email.toLowerCase()))

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 })
    }

    const body = await request.json()
    const updates: Record<string, unknown> = {}

    if (typeof body?.name === "string") updates.name = body.name.trim()
    if (typeof body?.category === "string")
      updates.category = body.category.trim()
    if (typeof body?.location === "string")
      updates.location = body.location.trim()
    if (typeof body?.description === "string")
      updates.description = body.description.trim()
    if (body?.price !== undefined) {
      const price = Number(body.price)
      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json({ error: "Invalid price." }, { status: 400 })
      }
      updates.price = price
    }
    if (typeof body?.isActive === "boolean") updates.isActive = body.isActive
    if (typeof body?.status === "string") {
      if (!isAdmin) {
        return NextResponse.json(
          { error: "Only administrators can approve or reject services." },
          { status: 403 }
        )
      }
      if (!["pending", "approved", "rejected"].includes(body.status)) {
        return NextResponse.json(
          { error: "Unsupported service status." },
          { status: 400 }
        )
      }
      updates.status = body.status
    }
    if (Array.isArray(body?.images)) {
      updates.images = body.images.filter(
        (url: unknown): url is string => typeof url === "string"
      )
    }

    if (updates.isActive === true && existing.isActive === false) {
      const identity = {
        vendorId: typeof existing.vendorId === "string" ? existing.vendorId : "",
        vendorEmail:
          typeof existing.vendorEmail === "string" ? existing.vendorEmail : "",
      }
      if (identity.vendorId || identity.vendorEmail) {
        const userDoc = await syncVendorSubscriptionExpiry(db, identity)
        const isPremium = isVendorPremiumActive(userDoc)
        const activeCount = await countVendorActiveServices(db, identity)
        if (!canPublishActiveService(isPremium, activeCount)) {
          return NextResponse.json(
            {
              error: `Free Plan allows up to ${FREE_PLAN_SERVICE_LIMIT} active services. Upgrade to Premium to reactivate more services.`,
              upgradeRequired: true,
            },
            { status: 403 }
          )
        }
      }
    }

    const updated = await db
      .collection("jobs")
      .findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { ...updates, updatedAt: new Date().toISOString() } },
        { returnDocument: "after" }
      )

    if (!updated) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 })
    }

    return NextResponse.json({ ...updated, _id: updated._id.toString() })
  } catch (error) {
    console.error("PATCH /api/jobs/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update service." },
      { status: 500 }
    )
  }
}

export async function DELETE(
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
      return NextResponse.json({ error: "Invalid service ID." }, { status: 400 })
    }

    const existing = await db
      .collection("jobs")
      .findOne({ _id: new ObjectId(id) })
    if (!existing) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 })
    }

    const isAdmin = session.user.role === "admin"
    const isOwner =
      session.user.role === "vendor" &&
      ((existing.vendorId && existing.vendorId === session.user.id) ||
        (existing.vendorEmail &&
          session.user.email &&
          existing.vendorEmail.toLowerCase() ===
            session.user.email.toLowerCase()))

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 })
    }

    const result = await db
      .collection("jobs")
      .deleteOne({ _id: new ObjectId(id) })

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 })
    }

    return NextResponse.json({ deleted: true, id })
  } catch (error) {
    console.error("DELETE /api/jobs/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to delete service." },
      { status: 500 }
    )
  }
}
