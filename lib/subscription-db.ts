import { ObjectId, type Db } from "mongodb"
import { auth } from "@/lib/auth"
import { FREE_PLAN_SERVICE_LIMIT } from "@/lib/stripe"

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export interface VendorIdentity {
  vendorId?: string
  vendorEmail?: string
}

export async function getServerSession(headers: Headers) {
  return auth.api.getSession({ headers })
}

export async function findVendorUserDoc(db: Db, identity: VendorIdentity) {
  const filters: Record<string, unknown>[] = []
  if (identity.vendorId && ObjectId.isValid(identity.vendorId)) {
    filters.push({ _id: new ObjectId(identity.vendorId) })
  }
  if (identity.vendorId) {
    filters.push({ id: identity.vendorId })
  }
  if (identity.vendorEmail) {
    filters.push({
      email: {
        $regex: `^${escapeRegex(identity.vendorEmail.trim())}$`,
        $options: "i",
      },
    })
  }

  if (filters.length === 0) return null
  return db.collection("user").findOne({ $or: filters })
}

export function isSubscriptionExpired(userDoc: Record<string, unknown> | null) {
  if (!userDoc) return false
  const expiresAt =
    typeof userDoc.subscriptionExpiresAt === "string"
      ? userDoc.subscriptionExpiresAt
      : ""
  if (!expiresAt) return false
  const ts = new Date(expiresAt).getTime()
  return Number.isFinite(ts) && ts <= Date.now()
}

export function isVendorPremiumActive(userDoc: Record<string, unknown> | null) {
  if (!userDoc) return false
  if (userDoc.subscriptionPlan !== "premium") return false
  if (userDoc.subscriptionStatus !== "active") return false
  if (isSubscriptionExpired(userDoc)) return false
  return true
}

export async function syncVendorSubscriptionExpiry(
  db: Db,
  identity: VendorIdentity
) {
  const userDoc = await findVendorUserDoc(db, identity)
  if (!userDoc) return null

  if (
    userDoc.subscriptionPlan === "premium" &&
    userDoc.subscriptionStatus === "active" &&
    isSubscriptionExpired(userDoc)
  ) {
    await db.collection("user").updateOne(
      { _id: userDoc._id },
      {
        $set: {
          subscriptionPlan: "free",
          subscriptionStatus: "expired",
          updatedAt: new Date(),
        },
      }
    )
    return {
      ...userDoc,
      subscriptionPlan: "free",
      subscriptionStatus: "expired",
    }
  }

  return userDoc
}

export async function countVendorActiveServices(
  db: Db,
  identity: VendorIdentity
): Promise<number> {
  const ownerConditions: Record<string, unknown>[] = []
  if (identity.vendorEmail?.trim()) {
    ownerConditions.push({
      vendorEmail: {
        $regex: `^${escapeRegex(identity.vendorEmail.trim())}$`,
        $options: "i",
      },
    })
  }
  if (identity.vendorId?.trim()) {
    ownerConditions.push({ vendorId: identity.vendorId.trim() })
  }

  if (ownerConditions.length === 0) return 0

  return db.collection("jobs").countDocuments({
    $or: ownerConditions,
    isActive: { $ne: false },
  })
}

export async function updateVendorSubscriptionRecord(
  db: Db,
  identity: VendorIdentity,
  updates: {
    subscriptionPlan: "free" | "premium"
    subscriptionStatus: string
    stripeCustomerId?: string | null
    stripeSubscriptionId?: string | null
    subscriptionExpiresAt?: string | null
  }
) {
  const userDoc = await findVendorUserDoc(db, identity)
  if (!userDoc) return null

  const $set: Record<string, unknown> = {
    subscriptionPlan: updates.subscriptionPlan,
    subscriptionStatus: updates.subscriptionStatus,
    updatedAt: new Date(),
  }
  if (updates.stripeCustomerId !== undefined) {
    $set.stripeCustomerId = updates.stripeCustomerId
  }
  if (updates.stripeSubscriptionId !== undefined) {
    $set.stripeSubscriptionId = updates.stripeSubscriptionId
  }
  if (updates.subscriptionExpiresAt !== undefined) {
    $set.subscriptionExpiresAt = updates.subscriptionExpiresAt
  }

  await db.collection("user").updateOne({ _id: userDoc._id }, { $set })
  return userDoc
}

export function canPublishActiveService(
  isPremium: boolean,
  activeServicesCount: number
): boolean {
  return isPremium || activeServicesCount < FREE_PLAN_SERVICE_LIMIT
}
