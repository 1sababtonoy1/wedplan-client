"use client"

import * as React from "react"
import Link from "next/link"
import {
  Briefcase,
  Clock,
  CreditCard,
  DollarSign,
  Loader2,
  ShieldAlert,
  Store,
  UserCheck,
  Users,
} from "lucide-react"
import { useSession } from "@/lib/auth-client"
import {
  getAdminOverview,
  type AdminOverviewStats,
} from "@/lib/actions/admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function AdminDashboardPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const role = session?.user?.role

  const [stats, setStats] = React.useState<AdminOverviewStats | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (sessionLoading || role !== "admin") return
    let active = true
    getAdminOverview()
      .then((data) => {
        if (!active) return
        setStats(data)
        setErrorMsg(null)
      })
      .catch((err: unknown) => {
        if (!active) return
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load admin overview."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [role, sessionLoading])

  if (sessionLoading || (role === "admin" && loading && !stats && !errorMsg)) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading admin overview...
        </div>
      </div>
    )
  }

  if (!session?.user || role !== "admin") {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card>
          <CardContent className="flex flex-col items-center py-10 text-center">
            <ShieldAlert className="size-10 text-rose-600" />
            <h1 className="mt-3 font-serif text-xl font-bold">
              Admin Access Only
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              You must be signed in with an administrator account to view this
              dashboard.
            </p>
            <Link href="/" className="mt-5">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const metricCards = [
    {
      label: "Total Registered Users",
      value: stats?.totalUsers ?? 0,
      icon: Users,
      iconBg:
        "bg-rose-50 text-[#881c36] dark:bg-rose-950/50 dark:text-rose-300",
    },
    {
      label: "Total Vendors",
      value: stats?.totalVendors ?? 0,
      icon: Store,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300",
    },
    {
      label: "Total Customers",
      value: stats?.totalCustomers ?? 0,
      icon: UserCheck,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300",
    },
    {
      label: "Total Services",
      value: stats?.totalServices ?? 0,
      icon: Briefcase,
      iconBg:
        "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300",
    },
    {
      label: "Pending Services",
      value: stats?.pendingServices ?? 0,
      icon: Clock,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300",
    },
    {
      label: "Total Transactions",
      value: stats?.totalTransactions ?? 0,
      icon: CreditCard,
      iconBg:
        "bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-300",
    },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          Admin Dashboard Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitor platform growth, approve vendor services, manage users, and
          audit Stripe transactions.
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

      {/* 6 Stat Cards (3x2 grid) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metricCards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label} className="rounded-2xl border-border/70 shadow-xs">
              <CardContent className="flex items-center justify-between pt-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {card.label}
                  </p>
                  <p className="mt-2 font-serif text-2xl font-bold text-foreground">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`flex size-10 items-center justify-center rounded-xl ${card.iconBg}`}
                >
                  <Icon className="size-5" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Bottom 2 Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-2xl border-border/70 shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 font-serif text-lg">
              <DollarSign className="size-4 text-emerald-600" />
              <span>Verified Subscription Revenue</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="font-serif text-3xl font-bold text-foreground">
              ${(stats?.verifiedRevenue ?? 0).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              Calculated strictly from Stripe webhook-verified completed
              transactions.
            </p>
            <Link href="/dashboard/admin/transactions" className="inline-block">
              <Button variant="outline" size="sm" className="rounded-lg">
                View Transactions
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/70 shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="font-serif text-lg">
              Quick Moderation
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2.5 pt-2">
            <Link href="/dashboard/admin/services?status=pending">
              <Button
                size="sm"
                className="rounded-lg bg-[#881c36] text-white hover:bg-[#72162c]"
              >
                Review Pending Services ({stats?.pendingServices ?? 0})
              </Button>
            </Link>
            <Link href="/dashboard/admin/users">
              <Button variant="outline" size="sm" className="rounded-lg">
                Manage Users
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
