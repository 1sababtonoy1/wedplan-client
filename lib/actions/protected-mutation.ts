"use server"

import { authFetch, protectedMutation } from "@/lib/core/server"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

function assertLocalApiPath(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("Protected API calls require a local API path.")
  }
}

export async function runProtectedFetch(path: string) {
  assertLocalApiPath(path)

  const response = await authFetch(`${BASE_URL}${path}`)
  const result = await response.json().catch(() => null)
  return { ok: response.ok, status: response.status, result }
}

export async function runProtectedMutation(
  path: string,
  method: string,
  data?: unknown
) {
  assertLocalApiPath(path)

  const response = await protectedMutation(`${BASE_URL}${path}`, method, data)
  const result = await response.json().catch(() => null)
  return { ok: response.ok, status: response.status, result }
}
