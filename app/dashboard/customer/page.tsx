"use client"

import * as React from "react"
import Link from "next/link"
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Search,
  XCircle,
} from "lucide-react"
import { useSession } from "@/lib/auth-client"
import { getCustomerBookings, type BookingRecord } from "@/lib/actions/bookings"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  if (s === "rejected" || s === "cancelled") {
    return {
      label: s === "cancelled" ? "Cancelled" : "Rejected",
      className:
        "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900",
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

export default function CustomerDashboardPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const customerEmail = session?.user?.email

  const [bookings, setBookings] = React.useState<BookingRecord[]>([])
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (sessionLoading || !customerEmail) return

    let active = true
    const loadBookings = async () => {
      try {
        setLoading(true)
        const data = await getCustomerBookings(customerEmail)
        if (!active) return
        setBookings(data)
      } catch {
        // Keep empty list on error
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

  const totalCount = bookings.length
  const pendingCount = bookings.filter((b) => b.status === "pending").length
  const acceptedCount = bookings.filter((b) => b.status === "accepted").length
  const rejectedCount = bookings.filter((b) => b.status === "rejected").length

  const stats = [
    {
      label: "Total Booking Requests",
      value: totalCount,
      icon: Calendar,
      iconBg: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
    },
    {
      label: "Pending Bookings",
      value: pendingCount,
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300",
    },
    {
      label: "Accepted Bookings",
      value: acceptedCount,
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300",
    },
    {
      label: "Rejected Bookings",
      value: rejectedCount,
      icon: XCircle,
      iconBg: "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300",
    },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          Customer Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your wedding service inquiries and confirmed vendors at a
          glance.
        </p>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center justify-between pt-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-serif text-2xl font-bold text-foreground">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`flex size-10 items-center justify-center rounded-xl ${stat.iconBg}`}
                >
                  <Icon className="size-5" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Recent Booking Requests */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="font-serif text-lg">
            Recent Booking Requests
          </CardTitle>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/customer/bookings">
              <Button variant="outline" size="sm">
                Manage All
              </Button>
            </Link>
            <Link href="/services">
              <Button
                size="sm"
                className="gap-1.5 bg-[#881c36] text-white hover:bg-[#72162c]"
              >
                <Search className="size-3.5" />
                Browse Services
              </Button>
            </Link>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" />
              Loading your booking requests...
            </div>
          ) : bookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
              <p className="text-sm font-medium text-foreground">
                No booking requests yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Explore our wedding marketplace to send your first inquiry.
              </p>
              <Link href="/services" className="mt-4">
                <Button className="bg-[#881c36] text-white hover:bg-[#72162c]">
                  Explore Services
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 5).map((booking) => {
                const badge = getStatusBadge(booking.status)
                return (
                  <div
                    key={booking._id}
                    className="flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-serif text-base font-semibold text-foreground">
                        {booking.serviceName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Event Date: {formatDate(booking.eventDate)} &bull;{" "}
                        {booking.eventLocation}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "w-fit rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                        badge.className
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
