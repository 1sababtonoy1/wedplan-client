import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { getDb } from "@/lib/db"
import { findVendorUserDoc, isUserDocBlocked } from "@/lib/subscription-db"

export type AppRole = "customer" | "vendor" | "admin"

const DASHBOARD_BY_ROLE: Record<AppRole, string> = {
  customer: "/dashboard/customer",
  vendor: "/dashboard/vendor",
  admin: "/dashboard/admin",
}

export async function getToken() {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })

  if (!session?.session?.token) {
    redirect("/unauthorized")
  }

  return session.session.token
}

export async function authFetch(api: string) {
  const reqHeaders = await headers()
  const token = await getToken()
  const res = await fetch(api, {
    headers: {
      authorization: `Bearer ${token}`,
      ...(reqHeaders.get("cookie")
        ? { cookie: reqHeaders.get("cookie") as string }
        : {}),
    },
  })

  if (res.status === 401 || res.status === 403) {
    redirect("/unauthorized")
  }

  return res
}

export const protectedMutation = async (api: string, method: string, data?: unknown)=>{
const reqHeaders = await headers();
const token = await getToken();
const res = await fetch(api, {
  method: method,
  headers: {
    'content-type': 'application/json',
    authorization: `Bearer ${token}`,
    ...(reqHeaders.get("cookie")
      ? { cookie: reqHeaders.get("cookie") as string }
      : {}),
  },
  body: data? JSON.stringify(data): null,

})

return res;
}

export async function requireRole(
  expectedRole: AppRole | AppRole[]
) {
  const reqHeaders = await headers()
  const session = await auth.api.getSession({ headers: reqHeaders })

  if (!session?.user) {
    redirect("/sign-in")
  }

  const db = await getDb()
  const userDoc = await findVendorUserDoc(db, {
    vendorId: session.user.id,
    vendorEmail: session.user.email,
  })

  if (isUserDocBlocked(userDoc)) {
    redirect("/sign-in?blocked=1")
  }

  const actualRole: AppRole =
    session.user.role === "vendor" || session.user.role === "admin"
      ? session.user.role
      : "customer"

  const allowed = Array.isArray(expectedRole)
    ? expectedRole
    : [expectedRole]

  if (!allowed.includes(actualRole)) {
    redirect(DASHBOARD_BY_ROLE[actualRole])
  }

  return session
}
