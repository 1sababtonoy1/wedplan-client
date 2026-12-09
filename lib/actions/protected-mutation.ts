"use server"

import { protectedMutation } from "@/lib/core/server"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

export async function runProtectedMutation(
  path: string,
  method: string,
  data?: unknown
) {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("Protected mutations require a local API path.")
  }

  const response = await protectedMutation(`${BASE_URL}${path}`, method, data)
  const result = await response.json().catch(() => null)
  return { ok: response.ok, status: response.status, result }
}
