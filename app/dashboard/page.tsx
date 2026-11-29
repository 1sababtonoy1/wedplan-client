"use client"

import * as React from "react"
import Link from "next/link"
import {
  LayoutDashboard,
  CheckCircle2,
  DollarSign,
  Users,
  Clock,
} from "lucide-react"
import { useSession } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"

export default function DashboardPage() {
  const { data: session } = useSession()
  const user = session?.user

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-6">
        <div>
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-sm font-medium">
            <LayoutDashboard className="size-4" />
            <span>Wedding Dashboard</span>
          </div>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-foreground">
            Welcome, {user?.name || "Happy Couple"}!
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your wedding checklist, vendor bookings, and budget in one place.
          </p>
        </div>

        <Link href="/services">
          <Button
            size="sm"
            className="rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-xs self-start sm:self-auto"
          >
            Find More Vendors
          </Button>
        </Link>
      </div>

      {/* Stats Overview */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Days Until Wedding",
            value: "142 Days",
            sub: "Target: Oct 18, 2027",
            icon: Clock,
            color: "text-rose-600",
          },
          {
            label: "Confirmed Vendors",
            value: "4 of 7",
            sub: "Venue, Photo, Music, Cake",
            icon: CheckCircle2,
            color: "text-emerald-600",
          },
          {
            label: "Estimated Budget",
            value: "$28,500",
            sub: "65% of $44,000 allocated",
            icon: DollarSign,
            color: "text-amber-600",
          },
          {
            label: "Guest RSVP Count",
            value: "118 of 150",
            sub: "82% response rate",
            icon: Users,
            color: "text-blue-600",
          },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-border/60 bg-card p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </span>
                <Icon className={`size-4 ${stat.color}`} />
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-foreground font-serif">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.sub}</p>
            </div>
          )
        })}
      </div>

      {/* Booked Vendors Section */}
      <div className="mt-10">
        <h2 className="font-serif text-xl font-bold text-foreground">
          My Booked Vendors
        </h2>
        <div className="mt-4 rounded-2xl border border-border/60 bg-card p-6 text-center text-sm text-muted-foreground">
          <p>You have 4 active vendor conversations in progress.</p>
          <Link href="/services">
            <Button variant="outline" size="sm" className="mt-3 rounded-full">
              Browse Available Vendors
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
