"use client"

import * as React from "react"
import Link from "next/link"
import {
  Calendar,
  Check,
  Loader2,
  Mail,
  MapPin,
  User,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth-client"
import {
  getVendorBookings,
  respondToBooking,
  type BookingRecord,
} from "@/lib/actions/bookings"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

function getStatusBadge(status: string) {
  const normalized = status.toLowerCase()
  if (normalized === "accepted") {
    return {
      label: "Accepted",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900",
    }
  }
  if (normalized === "rejected") {
    return {
      label: "Rejected",
      className:
        "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900",
    }
  }
  if (normalized === "cancelled") {
    return {
      label: "Cancelled",
      className: "bg-muted text-muted-foreground border-border",
    }
  }
  return {
    label: "Pending",
    className:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900",
  }
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export default function VendorBookingsPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const vendorEmail = session?.user?.email
  const vendorId = session?.user?.id

  const [bookings, setBookings] = React.useState<BookingRecord[]>([])
  const [loading, setLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [busyAction, setBusyAction] = React.useState<{
    id: string
    action: "accepted" | "rejected"
  } | null>(null)

  React.useEffect(() => {
    if (sessionLoading || (!vendorEmail && !vendorId)) return

    let active = true
    const loadBookings = async () => {
      try {
        setLoading(true)
        setErrorMsg(null)
        const data = await getVendorBookings(vendorEmail || "", vendorId)
        if (!active) return
        setBookings(data)
      } catch (err: unknown) {
        if (!active) return
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to load booking requests."
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadBookings()
    return () => {
      active = false
    }
  }, [sessionLoading, vendorEmail, vendorId])

  const handleDecision = async (
    booking: BookingRecord,
    decision: "accepted" | "rejected"
  ) => {
    if (!vendorEmail && !vendorId) return

    setBusyAction({ id: booking._id, action: decision })
    try {
      const updated = await respondToBooking(
        booking._id,
        decision,
        vendorEmail || "",
        vendorId
      )

      setBookings((prev) =>
        prev.map((item) =>
          item._id === booking._id ? { ...item, status: updated.status } : item
        )
      )

      toast.success(
        decision === "accepted"
          ? `Accepted booking request for "${booking.serviceName}".`
          : `Rejected booking request for "${booking.serviceName}".`
      )
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to update booking request."
      )
    } finally {
      setBusyAction(null)
    }
  }

  const isLoading = sessionLoading || loading

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          Booking Requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review incoming wedding inquiries from couples. Pending requests can
          be accepted or rejected once.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-16 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading booking requests...
        </div>
      ) : bookings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              <Calendar className="size-5" />
            </div>
            <h2 className="mt-4 font-serif text-lg font-semibold text-foreground">
              No booking requests yet
            </h2>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              When couples request a booking for one of your wedding services,
              it will appear here for you to accept or reject.
            </p>
            <Link href="/dashboard/vendor/services" className="mt-4">
              <Button variant="outline" size="sm">
                View My Services
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const badge = getStatusBadge(booking.status)
            const isPending = booking.status.toLowerCase() === "pending"
            const isBusy = busyAction?.id === booking._id

            return (
              <Card
                key={booking._id}
                className="overflow-hidden rounded-2xl border-border/70 py-0 shadow-xs"
              >
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-serif text-lg font-bold text-foreground">
                          {booking.serviceName}
                        </h3>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                            badge.className
                          )}
                        >
                          {badge.label}
                        </span>
                        <span className="text-xs font-semibold text-foreground/85">
                          ${booking.servicePrice.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="size-3.5 shrink-0" />
                          {booking.customerName || "Customer"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="size-3.5 shrink-0" />
                          {booking.customerEmail}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="size-3.5 shrink-0" />
                          Event Date: {formatDate(booking.eventDate)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3.5 shrink-0" />
                          {booking.eventLocation}
                        </span>
                      </div>
                    </div>

                    {isPending && (
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleDecision(booking, "accepted")}
                          className="gap-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          {isBusy && busyAction?.action === "accepted" ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Check className="size-3.5" />
                          )}
                          <span>Accept</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleDecision(booking, "rejected")}
                          className="gap-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700"
                        >
                          {isBusy && busyAction?.action === "rejected" ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <X className="size-3.5" />
                          )}
                          <span>Reject</span>
                        </Button>
                      </div>
                    )}
                  </div>

                  {booking.message && (
                    <div className="rounded-lg border border-border/60 bg-muted/30 px-3.5 py-2.5 text-xs text-foreground/85">
                      <span className="font-medium text-muted-foreground">
                        Couple&apos;s Note:{" "}
                      </span>
                      {booking.message}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
