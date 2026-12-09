import type { JobRecord } from "@/lib/actions/jobs"

export interface AdminOverviewStats {
  totalUsers: number
  totalVendors: number
  totalCustomers: number
  totalServices: number
  pendingServices: number
  totalTransactions: number
  verifiedRevenue: number
}

export interface AdminUserRecord {
  _id: string
  name: string
  email: string
  image?: string
  role: "customer" | "vendor" | "admin"
  businessName?: string
  phone?: string
  location?: string
  bio?: string
  isPremium: boolean
  blocked: boolean
  blockedAt?: string | null
  createdAt?: string | null
}

export interface AdminTransactionRecord {
  _id: string
  vendorName: string
  vendorEmail: string
  plan: string
  amount: number
  currency?: string
  status: string
  verifiedByWebhook: boolean
  createdAt: string
  paidAt?: string | null
}

export async function getAdminOverview(): Promise<AdminOverviewStats> {
  const response = await fetch("/api/admin/overview", { cache: "no-store" })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || "Failed to load admin overview.")
  }
  return result
}

export async function getAdminUsers(params?: {
  search?: string
  role?: string
}): Promise<AdminUserRecord[]> {
  const sp = new URLSearchParams()
  if (params?.search?.trim()) sp.set("search", params.search.trim())
  if (params?.role && params.role !== "all") sp.set("role", params.role)

  const qs = sp.toString()
  const response = await fetch(`/api/admin/users${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || "Failed to load users.")
  }
  return Array.isArray(result) ? result : []
}

export async function setUserBlocked(
  id: string,
  blocked: boolean
): Promise<{ _id: string; blocked: boolean; blockedAt: string | null }> {
  const response = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ blocked }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || "Failed to update user block status.")
  }
  return result
}

export async function getAdminServices(params?: {
  search?: string
  status?: string
  category?: string
}): Promise<JobRecord[]> {
  const sp = new URLSearchParams()
  if (params?.search?.trim()) sp.set("search", params.search.trim())
  if (params?.status && params.status !== "all") sp.set("status", params.status)
  if (params?.category && params.category !== "All Categories") {
    sp.set("category", params.category)
  }

  const qs = sp.toString()
  const response = await fetch(`/api/admin/services${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || "Failed to load services.")
  }
  return Array.isArray(result) ? result : []
}

export async function getAdminTransactions(): Promise<
  AdminTransactionRecord[]
> {
  const response = await fetch("/api/admin/transactions", { cache: "no-store" })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error || "Failed to load transactions.")
  }
  return Array.isArray(result) ? result : []
}
