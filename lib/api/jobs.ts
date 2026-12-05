import { buildJobsSearchParams, type JobsQueryParams } from "@/lib/actions/jobs"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

export const getJobs = async (params?: JobsQueryParams) => {
  const queryString = buildJobsSearchParams(params).toString()
  const url = queryString ? `${BASE_URL}/jobs?${queryString}` : `${BASE_URL}/jobs`
  const res = await fetch(url)
  return res.json()
}