"use client"

import * as React from "react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from "@/components/ui/sidebar"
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
  }, [pathname, role])

  const sessionPremium =
    session?.user?.premium === true ||
    (session?.user?.subscriptionPlan === "premium" &&
      session?.user?.subscriptionStatus === "active")
  const isPremiumVendor =
    role === "vendor" && (fetchedPremium ?? sessionPremium)
  const businessName =
    role === "vendor" && typeof session?.user?.businessName === "string"
      ? session.user.businessName
      : ""

  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-3">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Workspace
        </p>
        <div className="flex items-center justify-between gap-2">
          <p className="font-serif text-base font-semibold text-foreground">
            {portalLabelByRole[role]}
          </p>
          {role === "vendor" && (
            <span
              className={
                isPremiumVendor
                  ? "rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                  : "rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-[#881c36] dark:bg-rose-950/60 dark:text-rose-300"
              }
            >
              {isPremiumVendor ? "Premium" : "Free"}
            </span>
          )}
        </div>
        {businessName && (
          <p className="truncate text-[11px] text-muted-foreground">
            {businessName}
          </p>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {isPending
                ? Array.from({ length: 4 }).map((_, index) => (
                    <SidebarMenuItem key={`skeleton-${index}`}>
                      <SidebarMenuSkeleton showIcon />
                    </SidebarMenuItem>
                  ))
                : menuItemsByRole[role]?.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        render={<a href={item.url} />}
                        isActive={pathname === item.url}
                        className="data-active:bg-[#881c36] data-active:text-white data-active:hover:bg-[#72162c] data-active:hover:text-white"
                      >
                        <item.icon />
                        <span>{item.name}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter />
    </Sidebar>
  )
}
