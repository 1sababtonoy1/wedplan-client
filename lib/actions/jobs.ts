export interface JobFormData {
  name: string
  category: string
  price: number
  location: string
  description: string
  images?: string[]
  status: string
  isActive?: boolean
  vendorId?: string
  vendorEmail?: string
  vendorName?: string
}

export interface JobRecord extends JobFormData {
  _id?: string
  id?: string
  createdAt?: string
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

async function fetchWithFallback(path: string, init?: RequestInit) {
  try {
    const response = await fetch(`${BASE_URL}${path}`, init)
    if (response.status === 403 || response.status === 404) {
      return await fetch(`/api${path}`, init)
    }
    return response
  } catch {
    return await fetch(`/api${path}`, init)
  }
}

export const createJob = async (data: JobFormData) => {
  const response = await fetchWithFallback("/jobs", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      ...data,
      images: data.images ?? [],
    }),
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    const err = new Error(
      result?.message || result?.error || "Failed to save service to database."
    ) as Error & { upgradeRequired?: boolean }
    if (result?.upgradeRequired) err.upgradeRequired = true
    throw err
  }

  return result
}

export interface JobsQueryParams {
  category?: string
  location?: string
  search?: string
  minPrice?: number | string
  maxPrice?: number | string
  vendorId?: string
  vendorEmail?: string
  sort?: string
  page?: number
  limit?: number
}

export interface PaginatedJobsResponse {
  total: number
  page: number
  totalPages: number
  result: JobRecord[]
}

export function buildJobsSearchParams(params?: JobsQueryParams): URLSearchParams {
  const searchParams = new URLSearchParams()
  if (!params) return searchParams

  if (params.category && params.category !== "All Categories") {
    searchParams.set("category", params.category)
  }
  if (params.location?.trim()) {
    searchParams.set("location", params.location.trim())
  }
  if (params.search?.trim()) {
    searchParams.set("search", params.search.trim())
  }
  if (params.minPrice !== undefined && params.minPrice !== "") {
    searchParams.set("minPrice", String(params.minPrice))
  }
  if (params.maxPrice !== undefined && params.maxPrice !== "") {
    searchParams.set("maxPrice", String(params.maxPrice))
  }
  if (params.vendorId?.trim()) {
    searchParams.set("vendorId", params.vendorId.trim())
  }
  if (params.vendorEmail?.trim()) {
    searchParams.set("vendorEmail", params.vendorEmail.trim())
  }
  if (params.sort?.trim()) {
    searchParams.set("sort", params.sort.trim())
  }
  if (params.page && params.page > 0) {
    searchParams.set("page", String(params.page))
  }
  if (params.limit && params.limit > 0) {
    searchParams.set("limit", String(params.limit))
  }

  return searchParams
}

function extractJobList(payload: unknown): JobRecord[] {
  if (Array.isArray(payload)) {
    return payload as JobRecord[]
  }
  if (payload && typeof payload === "object") {
    const obj = payload as { result?: unknown; data?: unknown }
    if (Array.isArray(obj.result)) {
      return obj.result as JobRecord[]
    }
    if (Array.isArray(obj.data)) {
      return obj.data as JobRecord[]
    }
  }
  return []
}

export const getJobsPaginated = async (
  params?: JobsQueryParams
): Promise<PaginatedJobsResponse> => {
  const queryString = buildJobsSearchParams(params).toString()
  const path = queryString ? `/jobs?${queryString}` : "/jobs"

  const response = await fetchWithFallback(path, {
    cache: "no-store",
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      payload?.message || payload?.error || "Failed to load services."
    )
  }

  const list = extractJobList(payload)
  const total =
    payload && typeof payload === "object" && typeof payload.total === "number"
      ? payload.total
      : list.length
  const page =
    payload && typeof payload === "object" && typeof payload.page === "number"
      ? payload.page
      : params?.page || 1
  const totalPages =
    payload &&
    typeof payload === "object" &&
    typeof payload.totalPages === "number"
      ? payload.totalPages
      : Math.max(1, Math.ceil(total / (params?.limit || 12)))

  return {
    total,
    page,
    totalPages,
    result: list,
  }
}

export const getJobs = async (
  paramsOrEmail?: string | JobsQueryParams
): Promise<JobRecord[]> => {
  const params: JobsQueryParams | undefined =
    typeof paramsOrEmail === "string"
      ? { vendorEmail: paramsOrEmail }
      : paramsOrEmail

  const data = await getJobsPaginated(params)
  return data.result
}

export const getJobById = async (id: string): Promise<JobRecord> => {
  const response = await fetchWithFallback(`/jobs/${id}`, {
    cache: "no-store",
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      result?.message || result?.error || "Failed to load service details."
    )
  }

  return result?.data ?? result
}

export const updateJob = async (
  id: string,
  data: Partial<JobFormData>
): Promise<JobRecord> => {
  const response = await fetchWithFallback(`/jobs/${id}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(data),
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      result?.message || result?.error || "Failed to update service."
    )
  }

  return result?.data ?? result
}

export interface DeleteJobResponse {
  acknowledged?: boolean
  deletedCount?: number
  deleted?: boolean
  id?: string
}

export const deleteJob = async (id: string): Promise<DeleteJobResponse> => {
  const response = await fetchWithFallback(`/jobs/${id}`, {
    method: "DELETE",
  })

  const result: (DeleteJobResponse & { message?: string; error?: string }) | null =
    await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      result?.message || result?.error || "Failed to delete service."
    )
  }

  if (result && typeof result.deletedCount === "number" && result.deletedCount === 0) {
    throw new Error("Service not found or already deleted.")
  }

  return result ?? { acknowledged: true, deletedCount: 1 }
}
