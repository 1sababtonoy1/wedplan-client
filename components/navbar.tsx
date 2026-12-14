"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Heart,
  Menu,
  X,
  LayoutDashboard,
  User,
  LogOut,
  ChevronDown,
  Sparkles,
  Compass,
  Crown,
} from "lucide-react"

import { useSession, signOut } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ThemeToggle } from "@/components/theme-toggle"

const emptySubscribe = () => () => {}

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, isPending } = useSession()

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [isLoggingOut, setIsLoggingOut] = React.useState(false)
  const mounted = React.useSyncExternalStore(emptySubscribe, () => true, () => false)

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true)
      await signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/")
            router.refresh()
          },
        },
      })
    } catch (error) {
      console.error("Failed to logout:", error)
    } finally {
      setIsLoggingOut(false)
      setMobileMenuOpen(false)
    }
  }

  const user = session?.user
  const isAuthenticated = !!user
  const userRole =
    user?.role === "vendor"
      ? "vendor"
      : user?.role === "admin"
      ? "admin"
      : "customer"
  const isPremiumVendor =
    userRole === "vendor" &&
    (user?.premium === true ||
      (user?.subscriptionPlan === "premium" &&
        user?.subscriptionStatus === "active"))
  const roleBadge = {
    customer: {
      label: "Customer",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900",
    },
    vendor: {
      label: "Vendor",
      className:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900",
    },
    admin: {
      label: "Admin",
      className:
        "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900",
    },
  }[userRole]
  const dashboardHref =
    userRole === "vendor"
      ? "/dashboard/vendor"
      : userRole === "admin"
      ? "/dashboard/admin"
      : "/dashboard/customer"

  // Compute initials directly
  let userInitials = "WP"
  if (user?.name) {
    const parts = user.name.trim().split(" ")
    if (parts.length >= 2) {
      userInitials = `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    } else {
      userInitials = user.name.slice(0, 2).toUpperCase()
    }
  } else if (user?.email) {
    userInitials = user.email.slice(0, 2).toUpperCase()
  }

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/"
    }
    return pathname.startsWith(href)
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/85 backdrop-blur-md transition-all duration-200 supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand / Logo */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex items-center gap-2.5 transition-transform duration-150 active:scale-95"
            aria-label="WedPlan Home"
          >
            {/* Elegant Ring & Heart Badge */}
            <div className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-tr from-rose-500/20 via-pink-500/10 to-amber-500/20 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/60 shadow-xs transition-colors group-hover:border-rose-300 dark:group-hover:border-rose-700">
              <Heart className="size-4.5 fill-rose-500 text-rose-500 transition-transform duration-300 group-hover:scale-110" />
              <Sparkles className="absolute -top-1 -right-1 size-3 text-amber-500 animate-pulse" />
            </div>

            {/* Typography */}
            <div className="flex items-baseline">
              <span className="font-serif text-2xl font-bold tracking-tight text-foreground">
                Wed
                <span className="font-sans font-semibold text-rose-600 dark:text-rose-400">
                  Plan
                </span>
              </span>
              <span className="ml-0.5 size-1.5 rounded-full bg-rose-500" />
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Main Navigation">
            <Link
              href="/"
              className={cn(
                "relative px-3.5 py-1.5 text-sm font-medium rounded-full transition-all duration-200",
                isActive("/")
                  ? "bg-rose-50 text-rose-700 font-semibold dark:bg-rose-950/60 dark:text-rose-300 shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              Home
            </Link>
            <Link
              href="/services"
              className={cn(
                "relative px-3.5 py-1.5 text-sm font-medium rounded-full transition-all duration-200",
                isActive("/services")
                  ? "bg-rose-50 text-rose-700 font-semibold dark:bg-rose-950/60 dark:text-rose-300 shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              Browse Services
            </Link>
            {isAuthenticated && (
              <Link
                href={
                  userRole === "customer"
                    ? "/dashboard/customer/bookings"
                    : dashboardHref
                }
                className={cn(
                  "relative px-3.5 py-1.5 text-sm font-medium rounded-full transition-all duration-200",
                  isActive(
                    userRole === "customer"
                      ? "/dashboard/customer/bookings"
                      : dashboardHref
                  )
                    ? "bg-rose-50 text-rose-700 font-semibold dark:bg-rose-950/60 dark:text-rose-300 shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                )}
              >
                {userRole === "vendor"
                  ? "Vendor Hub"
                  : userRole === "admin"
                  ? "Admin Panel"
                  : "My Bookings"}
              </Link>
            )}
          </nav>
        </div>

        {/* Right Action Area (Desktop) */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />

          {/* Authentication State */}
          {!mounted || isPending ? (
            // Skeleton while checking auth to avoid layout shift
            <div className="flex items-center gap-2 animate-pulse">
              <div className="h-9 w-20 rounded-full bg-muted/70" />
              <div className="h-9 w-24 rounded-full bg-muted/70" />
            </div>
          ) : isAuthenticated ? (
            /* Authenticated: User Profile Dropdown */
            <DropdownMenu>
              <DropdownMenuTrigger
                className="group flex items-center gap-2.5 rounded-full border border-border/80 bg-card/85 py-1 pl-1 pr-3 text-left text-sm shadow-xs transition-all duration-150 hover:border-border hover:bg-accent/70 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                aria-label="Open user menu"
              >
                <div className="relative shrink-0">
                  <Avatar
                    size="sm"
                    className={cn(
                      "size-8 ring-2",
                      isPremiumVendor
                        ? "ring-amber-400/80 dark:ring-amber-500/70"
                        : "ring-border"
                    )}
                  >
                    <AvatarImage
                      src={user?.image || undefined}
                      alt={user?.name || "User avatar"}
                    />
                    <AvatarFallback className="bg-[#881c36]/10 text-xs font-semibold text-[#881c36] dark:bg-rose-950 dark:text-rose-200">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  {isPremiumVendor && (
                    <span
                      title="Premium Vendor"
                      className="absolute -right-0.5 -bottom-0.5 flex size-3.5 items-center justify-center rounded-full bg-amber-400 text-amber-950 ring-2 ring-background"
                    >
                      <Crown className="size-2 stroke-[2.5]" />
                    </span>
                  )}
                </div>

                <div className="flex max-w-[140px] flex-col leading-tight">
                  <span className="truncate text-xs font-semibold text-foreground">
                    {user?.name || "My Account"}
                  </span>
                  <span className="mt-0.5 truncate text-[10px] font-medium text-muted-foreground">
                    {isPremiumVendor ? "Premium Vendor" : roleBadge.label}
                  </span>
                </div>

                <ChevronDown className="ml-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[popup-open]:rotate-180" />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-64 rounded-xl border border-border/80 p-1.5 shadow-lg"
              >
                {/* User Info Header */}
                <div className="flex items-center gap-3 rounded-lg bg-muted/40 px-2.5 py-2.5">
                  <Avatar
                    size="default"
                    className={cn(
                      "size-9 ring-2",
                      isPremiumVendor
                        ? "ring-amber-400/80 dark:ring-amber-500/70"
                        : "ring-border"
                    )}
                  >
                    <AvatarImage
                      src={user?.image || undefined}
                      alt={user?.name || "User avatar"}
                    />
                    <AvatarFallback className="bg-[#881c36]/10 text-sm font-semibold text-[#881c36] dark:bg-rose-950 dark:text-rose-200">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-col space-y-0.5">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {user?.name || "User"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email || ""}
                    </p>
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      <span
                        className={cn(
                          "shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold leading-none",
                          roleBadge.className
                        )}
                      >
                        {roleBadge.label}
                      </span>
                      {isPremiumVendor && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                          <Crown className="size-2.5 text-amber-600" />
                          Premium
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <DropdownMenuSeparator className="my-1" />

                <DropdownMenuGroup>
                  <DropdownMenuItem
                    className="cursor-pointer gap-2.5 py-2 px-2.5 text-foreground font-medium rounded-lg hover:bg-accent focus:bg-accent"
                    onClick={() => router.push(dashboardHref)}
                  >
                    <LayoutDashboard className="size-4 text-muted-foreground" />
                    <span>Dashboard</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    className="cursor-pointer gap-2.5 py-2 px-2.5 text-foreground font-medium rounded-lg hover:bg-accent focus:bg-accent"
                    onClick={() => router.push("/profile-settings")}
                  >
                    <User className="size-4 text-muted-foreground" />
                    <span>Profile Settings</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="my-1" />

                <DropdownMenuItem
                  variant="destructive"
                  className="cursor-pointer gap-2.5 py-2 px-2.5 text-destructive font-medium rounded-lg hover:bg-destructive/10 dark:hover:bg-destructive/20 focus:bg-destructive/10 dark:focus:bg-destructive/20 focus:text-destructive"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                >
                  <LogOut className="size-4 text-destructive" />
                  <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            /* Unauthenticated: Sign In & Sign Up */
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground font-medium rounded-full px-4"
                onClick={() => router.push("/sign-in")}
              >
                Sign In
              </Button>
              <Button
                size="sm"
                className="rounded-full bg-rose-600 hover:bg-rose-700 text-white dark:bg-rose-600 dark:hover:bg-rose-500 font-medium px-4 shadow-xs transition-all hover:shadow-md active:scale-95"
                onClick={() => router.push("/sign-up")}
              >
                Sign Up
              </Button>
            </div>
          )}
        </div>

        {/* Mobile Actions & Menu Toggle */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle />

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-full text-foreground"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="size-5 transition-transform duration-200 rotate-90" />
            ) : (
              <Menu className="size-5 transition-transform duration-200" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Collapsible Navigation Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border/50 bg-background/95 backdrop-blur-lg px-4 pt-3 pb-6 animate-in slide-in-from-top-2 duration-200">
          <div className="space-y-1">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive("/")
                  ? "bg-rose-50 text-rose-700 font-semibold dark:bg-rose-950/60 dark:text-rose-300"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <Sparkles className="size-4 text-rose-500" />
              <span>Home</span>
            </Link>

            <Link
              href="/services"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive("/services")
                  ? "bg-rose-50 text-rose-700 font-semibold dark:bg-rose-950/60 dark:text-rose-300"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <Compass className="size-4 text-rose-500" />
              <span>Browse Services</span>
            </Link>
          </div>

          <div className="my-3 border-t border-border/50" />

          {/* Mobile Auth Section */}
          {!mounted || isPending ? (
            <div className="space-y-2 py-2 animate-pulse">
              <div className="h-10 w-full rounded-lg bg-muted/60" />
            </div>
          ) : isAuthenticated ? (
            /* Authenticated in Mobile Menu */
            <div className="space-y-2">
              <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-muted/40 border border-border/40">
                <Avatar size="default" className="ring-1 ring-border">
                  <AvatarImage
                    src={user?.image || undefined}
                    alt={user?.name || "User avatar"}
                  />
                  <AvatarFallback className="bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-semibold text-sm">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-foreground truncate">
                      {user?.name || "User"}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none",
                        roleBadge.className
                      )}
                    >
                      {roleBadge.label}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground truncate">
                    {user?.email}
                  </span>
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground hover:bg-muted/60 transition-colors"
                >
                  <LayoutDashboard className="size-4 text-muted-foreground" />
                  <span>Dashboard</span>
                </Link>

                <Link
                  href="/profile-settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground hover:bg-muted/60 transition-colors"
                >
                  <User className="size-4 text-muted-foreground" />
                  <span>Profile Settings</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 dark:hover:bg-destructive/20 transition-colors cursor-pointer text-left"
                >
                  <LogOut className="size-4 text-destructive" />
                  <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Unauthenticated in Mobile Menu */
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                variant="outline"
                className="w-full rounded-xl justify-center font-medium"
                onClick={() => {
                  setMobileMenuOpen(false)
                  router.push("/sign-in")
                }}
              >
                Sign In
              </Button>
              <Button
                className="w-full rounded-xl justify-center bg-rose-600 hover:bg-rose-700 text-white dark:bg-rose-600 dark:hover:bg-rose-500 font-medium shadow-xs"
                onClick={() => {
                  setMobileMenuOpen(false)
                  router.push("/sign-up")
                }}
              >
                Sign Up
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
