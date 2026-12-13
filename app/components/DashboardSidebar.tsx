"use client"

import * as React from "react"
import Link from "next/link"
import { useSession } from "@/lib/auth-client"
import { getVendorSubscription } from "@/lib/actions/subscription"
import {
  Briefcase,
  Calendar,
  CreditCard,
  Crown,
  LayoutGrid,
  PlusCircle,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react"
import { usePathname } from "next/navigation"

export type DashboardRole = "customer" | "vendor" | "admin"

export interface DashboardMenuItem {
  id: string
  name: string
  url: string
  icon: LucideIcon
}

const portalLabelByRole: Record<DashboardRole, string> = {
  customer: "Customer Portal",
  vendor: "Vendor Portal",
  admin: "Admin Portal",
}

const menuItemsByRole: Record<DashboardRole, DashboardMenuItem[]> = {
  customer: [
    {
      id: "customer-overview",
      name: "Overview",
      url: "/dashboard/customer",
      icon: LayoutGrid,
    },
    {
      id: "customer-bookings",
      name: "My Bookings",
      url: "/dashboard/customer/bookings",
      icon: Calendar,
    },
    {
      id: "customer-profile",
      name: "Profile Settings",
      url: "/profile-settings",
      icon: Settings,
    },
  ],
  vendor: [
    {
      id: "vendor-overview",
      name: "Overview",
      url: "/dashboard/vendor",
      icon: LayoutGrid,
    },
    {
      id: "vendor-services",
      name: "My Services",
      url: "/dashboard/vendor/services",
      icon: Briefcase,
    },
    {
      id: "vendor-add-service",
      name: "Add Service",
      url: "/dashboard/vendor/add-service",
      icon: PlusCircle,
    },
    {
      id: "vendor-bookings",
      name: "Booking Requests",
      url: "/dashboard/vendor/bookings",
      icon: Calendar,
    },
    {
      id: "vendor-subscription",
      name: "Subscription",
      url: "/dashboard/vendor/subscription",
      icon: Crown,
    },
    {
      id: "vendor-profile",
      name: "Profile Settings",
      url: "/profile-settings",
      icon: Settings,
    },
  ],
  admin: [
    {
      id: "admin-overview",
      name: "Overview",
      url: "/dashboard/admin",
      icon: LayoutGrid,
    },
    {
      id: "admin-users",
      name: "Manage Users",
      url: "/dashboard/admin/users",
      icon: Users,
    },
    {
      id: "admin-services",
      name: "Manage Services",
      url: "/dashboard/admin/services",
      icon: Briefcase,
    },
    {
      id: "admin-transactions",
      name: "Transactions",
      url: "/dashboard/admin/transactions",
      icon: CreditCard,
    },
    {
      id: "admin-profile",
      name: "Profile Settings",
      url: "/profile-settings",
      icon: Settings,
    },
  ],
}

export function DashboardSidebar() {
  const { data: session, isPending } = useSession()
  const pathname = usePathname()
  const role: DashboardRole =
    session?.user?.role === "vendor" || session?.user?.role === "admin"
      ? session.user.role
      : "customer"

  const [fetchedPremium, setFetchedPremium] = React.useState<boolean | null>(null)

  React.useEffect(() => {
    if (role !== "vendor") return
    let active = true
    getVendorSubscription()
      .then((data) => {
        if (active) setFetchedPremium(Boolean(data.isPremium))
      })
      .catch(() => {
        // Ignore silent fetch error and fall back to session claim
      })
    return () => {
      active = false
    }
  }, [role])

  const sessionPremium =
    session?.user?.premium === true ||
    (session?.user?.subscriptionPlan === "premium" &&
      session?.user?.subscriptionStatus === "active")
  const isPremiumVendor =
    role === "vendor" && (fetchedPremium ?? sessionPremium)

  return (
    <aside className="w-full shrink-0 self-start rounded-2xl border border-border bg-card p-4 shadow-sm lg:sticky lg:top-6 lg:w-64">
      <header className="border-b border-border pb-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Workspace
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="font-serif text-lg font-semibold text-foreground">
            {portalLabelByRole[role]}
          </p>
          {role === "vendor" && (
            <span
              className={
                isPremiumVendor
                  ? "rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                  : "rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-[#881c36] dark:bg-rose-950/60 dark:text-rose-300"
              }
            >
              {isPremiumVendor ? "Premium" : "Free"}
            </span>
          )}
        </div>
      </header>

      <nav aria-label="Dashboard navigation" className="pt-4">
        <p className="mb-3 px-2 text-sm font-medium text-muted-foreground">
          Navigation
        </p>
        <ul className="space-y-1">
          {isPending
            ? Array.from({ length: 4 }).map((_, index) => (
                <li
                  key={`skeleton-${index}`}
                  className="h-11 animate-pulse rounded-xl bg-muted"
                />
              ))
            : menuItemsByRole[role]?.map((item) => {
                const isActive = pathname === item.url

                return (
                  <li key={item.id}>
                    <Link
                      href={item.url}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#881c36] text-white hover:bg-[#72162c]"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <item.icon className="size-5 shrink-0" />
                      <span>{item.name}</span>
                    </Link>
                  </li>
                )
              })}
        </ul>
      </nav>
    </aside>
  )
}
