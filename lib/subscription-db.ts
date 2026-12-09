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

export function isUserDocBlocked(userDoc: Record<string, unknown> | null): boolean {
  if (!userDoc) return false
  return userDoc.blocked === true || userDoc.banned === true
}

export async function isSessionUserBlocked(
  db: Db,
  session: Awaited<ReturnType<typeof getServerSession>>
): Promise<boolean> {
  if (!session?.user) return false
  const sUser = session.user as Record<string, unknown>
  if (sUser.blocked === true || sUser.banned === true) return true
  const userDoc = await findVendorUserDoc(db, {
    vendorId: session.user.id,
    vendorEmail: session.user.email,
  })
  return isUserDocBlocked(userDoc)
}

export function isSubscriptionExpired(userDoc: Record<string, unknown> | null) {
  if (!userDoc) return false
  const rawPeriodEnd = userDoc.currentPeriodEnd ?? userDoc.subscriptionExpiresAt
  const expiresAt =
    rawPeriodEnd instanceof Date
      ? rawPeriodEnd.toISOString()
      : typeof rawPeriodEnd === "string"
        ? rawPeriodEnd
        : ""
  if (!expiresAt) return false
  const ts = new Date(expiresAt).getTime()
  return Number.isFinite(ts) && ts <= Date.now()
}

export function isVendorPremiumActive(userDoc: Record<string, unknown> | null) {
  if (!userDoc) return false
  if (isSubscriptionExpired(userDoc)) return false
  if (userDoc.premium === true) return true
  if (
    userDoc.subscriptionPlan === "premium" &&
    (userDoc.subscriptionStatus === "active" ||
      userDoc.subscriptionStatus === "trialing")
  ) {
    return true
  }
  return false
}

export async function syncVendorSubscriptionExpiry(
  db: Db,
  identity: VendorIdentity
) {
  const userDoc = await findVendorUserDoc(db, identity)
  if (!userDoc) return null

  const wasPremium =
    userDoc.premium === true ||
    (userDoc.subscriptionPlan === "premium" &&
      userDoc.subscriptionStatus === "active")

  if (wasPremium && isSubscriptionExpired(userDoc)) {
    await db.collection("user").updateOne(
      { _id: userDoc._id },
      {
        $set: {
          premium: false,
          subscriptionPlan: "free",
          subscriptionStatus: "expired",
          updatedAt: new Date(),
        },
      }
    )
    return {
      ...userDoc,
      premium: false,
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
    premium: updates.subscriptionPlan === "premium",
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
