export interface BookingFormData {
  serviceId: string
  serviceName: string
  serviceCategory?: string
  servicePrice: number
  serviceImage?: string
  vendorName?: string
  vendorEmail?: string
  customerId?: string
  customerName?: string
  customerEmail: string
  eventDate: string
  eventLocation: string
  message?: string
}

export interface BookingRecord extends BookingFormData {
  _id: string
  status: "pending" | "accepted" | "rejected" | "cancelled" | string
  createdAt: string
}

export async function createBooking(
  data: BookingFormData
): Promise<BookingRecord> {
  const response = await fetch("/api/bookings", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(result?.error || "Failed to send booking request.")
  }

  return result
}

export async function getCustomerBookings(
  customerEmail: string
): Promise<BookingRecord[]> {
  const response = await fetch(
    `/api/bookings?customerEmail=${encodeURIComponent(customerEmail)}`,
    { cache: "no-store" }
  )

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(result?.error || "Failed to load bookings.")
  }

  return Array.isArray(result) ? result : []
}

export async function cancelBooking(
  id: string,
  customerEmail: string
): Promise<BookingRecord> {
  const response = await fetch(`/api/bookings/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status: "cancelled", customerEmail }),
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(result?.error || "Failed to cancel booking request.")
  }

  return result
}
