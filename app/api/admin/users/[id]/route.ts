import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/db"
import { getServerSession, isSessionUserBlocked } from "@/lib/subscription-db"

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

    const { id } = await params
    const body = await request.json().catch(() => null)
    if (typeof body?.blocked !== "boolean") {
      return NextResponse.json(
        { error: "Boolean blocked flag is required." },
        { status: 400 }
      )
    }

    const filters: Record<string, unknown>[] = [{ id }]
    if (ObjectId.isValid(id)) {
      filters.push({ _id: new ObjectId(id) })
    } else {
      filters.push({ _id: id })
    }

    const target = await db.collection("user").findOne({ $or: filters })
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 })
    }

    if (target.role === "admin") {
      return NextResponse.json(
        { error: "Administrator accounts cannot be blocked." },
        { status: 400 }
      )
    }

    const nextBlocked = Boolean(body.blocked)
    const blockedAt = nextBlocked ? new Date().toISOString() : null

    await db.collection("user").updateOne(
      { _id: target._id },
      {
        $set: {
          blocked: nextBlocked,
          banned: nextBlocked,
          banReason: nextBlocked ? "Blocked by administrator" : null,
          blockedAt,
          updatedAt: new Date(),
        },
      }
    )

    if (nextBlocked) {
      const userIdCandidates: unknown[] = [target._id, target._id.toString()]
      if (typeof target.id === "string") userIdCandidates.push(target.id)
      await db
        .collection("session")
        .deleteMany({ userId: { $in: userIdCandidates } })
    }

    return NextResponse.json({
      _id: target._id.toString(),
      blocked: nextBlocked,
      blockedAt,
    })
  } catch (error) {
    console.error("PATCH /api/admin/users/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update user status." },
      { status: 500 }
    )
  }
}
