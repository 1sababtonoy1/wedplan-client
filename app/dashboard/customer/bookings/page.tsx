"use client"

import * as React from "react"
import Link from "next/link"
import {
  Briefcase,
  Calendar,
  Eye,
  Loader2,
  MapPin,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth-client"
import {
  cancelBooking,
  getCustomerBookings,
  type BookingRecord,
} from "@/lib/actions/bookings"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

function getStatusBadge(status: string) {
  const s = status.toLowerCase()
  if (s === "accepted") {
    return {
      label: "Accepted",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900",
    }
  }
  if (s === "rejected") {
    return {
      label: "Rejected",
      className:
        "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900",
    }
  }
  if (s === "cancelled") {
    return {
      label: "Cancelled",
      className:
        "bg-muted text-muted-foreground border-border",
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

export default function CustomerBookingsPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const customerEmail = session?.user?.email

  const [bookings, setBookings] = React.useState<BookingRecord[]>([])
  const [loading, setLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const [detailsBooking, setDetailsBooking] =
    React.useState<BookingRecord | null>(null)
  const [cancellingBooking, setCancellingBooking] =
    React.useState<BookingRecord | null>(null)

  React.useEffect(() => {
    if (sessionLoading || !customerEmail) return

    let active = true
    const loadBookings = async () => {
      try {
        setLoading(true)
        setErrorMsg(null)
        const data = await getCustomerBookings(customerEmail)
        if (!active) return
        setBookings(data)
      } catch (err: unknown) {
        if (!active) return
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load your bookings."
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadBookings()
    return () => {
      active = false
    }
  }, [customerEmail, sessionLoading])

  const isLoading = sessionLoading || loading

  const handleCancelBooking = async (booking: BookingRecord) => {
    if (!customerEmail) return

    setBusyId(booking._id)
    try {
      const updated = await cancelBooking(booking._id, customerEmail)
      setBookings((prev) =>
        prev.map((item) =>
          item._id === booking._id ? { ...item, status: updated.status } : item
        )
      )
      setCancellingBooking(null)
      toast.success(`Booking request for "${booking.serviceName}" cancelled.`)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to cancel booking request."
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View all your submitted booking requests and cancel pending inquiries
          if plans change.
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
          Loading your bookings...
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
              Browse verified wedding vendors and send a booking inquiry for
              your special day.
            </p>
            <Link href="/services" className="mt-4">
              <Button className="rounded-xl bg-[#881c36] text-white hover:bg-[#72162c]">
                Browse Services
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const badge = getStatusBadge(booking.status)
            const isPending = booking.status.toLowerCase() === "pending"
            const isBusy = busyId === booking._id

            return (
              <Card key={booking._id} className="overflow-hidden py-0 shadow-xs">
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  {/* Left: Service Image & Info */}
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                      {booking.serviceImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={booking.serviceImage}
                          alt={booking.serviceName}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-muted-foreground">
                          <Briefcase className="size-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-bold text-foreground truncate">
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
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Vendor: {booking.vendorName || "WedPlan Vendor"} &bull; $
                        {booking.servicePrice.toLocaleString()}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="size-3.5 shrink-0" />
                          Event: {formatDate(booking.eventDate)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3.5 shrink-0" />
                          {booking.eventLocation}
                        </span>
                        <span>Requested: {formatDate(booking.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Details + Cancel Request */}
                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDetailsBooking(booking)}
                      className="gap-1.5 rounded-lg"
                    >
                      <Eye className="size-3.5" />
                      Details
                    </Button>

                    {isPending && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => setCancellingBooking(booking)}
                        className="gap-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700"
                      >
                        <XCircle className="size-3.5" />
                        Cancel Request
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Booking Details Dialog */}
      <Dialog
        open={!!detailsBooking}
        onOpenChange={(open) => {
          if (!open) setDetailsBooking(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">
              Booking Request Details
            </DialogTitle>
            <DialogDescription>
              {detailsBooking?.serviceName}
            </DialogDescription>
          </DialogHeader>

          {detailsBooking && (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Status</span>
                <span className="font-medium capitalize">
                  {detailsBooking.status}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Vendor</span>
                <span className="font-medium">
                  {detailsBooking.vendorName || "WedPlan Vendor"}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Price</span>
                <span className="font-medium">
                  ${detailsBooking.servicePrice.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Event Date</span>
                <span className="font-medium">
                  {formatDate(detailsBooking.eventDate)}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Event Location</span>
                <span className="font-medium">
                  {detailsBooking.eventLocation}
                </span>
              </div>
              {detailsBooking.message && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Your Message
                  </p>
                  <p className="mt-1 rounded-lg border border-border/60 bg-muted/30 p-3 text-xs leading-relaxed">
                    {detailsBooking.message}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDetailsBooking(null)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation AlertDialog */}
      <AlertDialog
        open={!!cancellingBooking}
        onOpenChange={(open) => {
          if (!open && !busyId) setCancellingBooking(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel booking request?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel your pending inquiry for{" "}
              <span className="font-medium text-foreground">
                {cancellingBooking?.serviceName}
              </span>
              ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!busyId}>Keep Request</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!busyId}
              onClick={() => {
                if (cancellingBooking) handleCancelBooking(cancellingBooking)
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {busyId ? "Cancelling..." : "Cancel Request"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
