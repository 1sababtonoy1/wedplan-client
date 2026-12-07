"use client"

import * as React from "react"
import Link from "next/link"
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  PlusCircle,
} from "lucide-react"
import { useSession } from "@/lib/auth-client"
import { getVendorBookings, type BookingRecord } from "@/lib/actions/bookings"
import { getJobs, type JobRecord } from "@/lib/actions/jobs"
import {
  getVendorSubscription,
  type VendorSubscriptionSummary,
} from "@/lib/actions/subscription"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function VendorDashboardPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const vendorEmail = session?.user?.email
  const vendorId = session?.user?.id

  const [services, setServices] = React.useState<JobRecord[]>([])
  const [bookings, setBookings] = React.useState<BookingRecord[]>([])
  const [subscription, setSubscription] =
    React.useState<VendorSubscriptionSummary | null>(null)

  React.useEffect(() => {
    if (sessionLoading || (!vendorEmail && !vendorId)) return

    let active = true
    const loadOverview = async () => {
      try {
        const [jobsData, bookingsData, subData] = await Promise.all([
          vendorEmail ? getJobs(vendorEmail) : Promise.resolve([]),
          getVendorBookings(vendorEmail || "", vendorId),
          getVendorSubscription().catch(() => null),
        ])
        if (!active) return
        const vendorServices = vendorEmail
          ? jobsData.filter(
              (item) => !item.vendorEmail || item.vendorEmail === vendorEmail
            )
          : jobsData
        setServices(vendorServices)
        setBookings(bookingsData)
        setSubscription(subData)
      } catch {
        // Keep zero counts on failure
      }
    }

    loadOverview()
    return () => {
      active = false
    }
  }, [sessionLoading, vendorEmail, vendorId])

  const isPremium = subscription?.isPremium ?? false
  const freeLimit = subscription?.freeLimit ?? 3
  const activeServiceCount =
    subscription?.activeServicesCount ??
    services.filter((s) => s.isActive !== false).length

  const totalServicesCount = services.length
  const approvedActiveCount = services.filter(
    (s) => (s.status || "").toLowerCase() === "approved" && s.isActive !== false
  ).length
  const pendingRequestsCount = bookings.filter(
    (b) => (b.status || "").toLowerCase() === "pending"
  ).length
  const acceptedBookingsCount = bookings.filter(
    (b) => (b.status || "").toLowerCase() === "accepted"
  ).length

  const stats = [
    {
      label: "Total Services",
      value: totalServicesCount,
      icon: Briefcase,
      iconBg:
        "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
    },
    {
      label: "Approved & Active",
      value: approvedActiveCount,
      icon: CheckCircle2,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300",
    },
    {
      label: "Pending Requests",
      value: pendingRequestsCount,
      icon: Clock,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300",
    },
    {
      label: "Accepted Bookings",
      value: acceptedBookingsCount,
      icon: Calendar,
      iconBg:
        "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300",
    },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          Vendor Dashboard Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitor your published wedding services, incoming couple requests, and
          subscription status.
        </p>
      </div>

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

      <Card className="bg-amber-50/40 dark:bg-amber-950/10">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 font-serif text-lg">
              <Crown className="size-4 text-amber-500" />
              <span>Current Subscription Plan</span>
              <span
                className={
                  isPremium
                    ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-sans text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "rounded-full border border-border bg-background px-2.5 py-0.5 font-sans text-xs font-medium text-muted-foreground"
                }
              >
                {isPremium ? "Premium Plan" : "Free Plan"}
              </span>
            </CardTitle>
            <CardDescription className="mt-1">
              {isPremium
                ? `Your Premium Vendor subscription is active (${activeServiceCount} active services, unlimited allowed).`
                : `Free Plan allows up to ${freeLimit} active wedding services (${activeServiceCount}/${freeLimit} used). Upgrade to Premium for unlimited services.`}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/vendor/add-service">
              <Button variant="outline" size="sm" className="gap-1.5">
                <PlusCircle className="size-4" />
                Add Service
              </Button>
            </Link>
            <Link href="/dashboard/vendor/subscription">
              <Button
                size="sm"
                className="bg-[#881c36] text-white hover:bg-[#72162c]"
              >
                {isPremium ? "Manage Subscription" : "Upgrade to Premium"}
              </Button>
            </Link>
          </div>
        </CardHeader>
      </Card>
    </div>
  )
}
