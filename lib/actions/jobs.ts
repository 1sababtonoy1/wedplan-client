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
    throw new Error(
      result?.message || result?.error || "Failed to save service to database."
    )
  }

  return result
}

export const getJobs = async (vendorEmail?: string): Promise<JobRecord[]> => {
  const path = vendorEmail
    ? `/jobs?vendorEmail=${encodeURIComponent(vendorEmail)}`
    : "/jobs"

  const response = await fetchWithFallback(path, {
    cache: "no-store",
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      result?.message || result?.error || "Failed to load services."
    )
  }

  if (Array.isArray(result)) {
    return result
  }

  if (Array.isArray(result?.data)) {
    return result.data
  }

  return []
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
