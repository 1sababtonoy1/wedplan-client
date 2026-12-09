"use client"

import * as React from "react"
import Link from "next/link"
import {
  Ban,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
} from "lucide-react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth-client"
import {
  getAdminUsers,
  setUserBlocked,
  type AdminUserRecord,
} from "@/lib/actions/admin"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

function getInitials(name?: string, email?: string) {
  const source = name?.trim() || email?.trim() || "WP"
  const parts = source.split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

function formatDate(value?: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export default function AdminManageUsersPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const role = session?.user?.role

  const [users, setUsers] = React.useState<AdminUserRecord[]>([])
  const [loading, setLoading] = React.useState(true)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState("all")
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [selectedUser, setSelectedUser] =
    React.useState<AdminUserRecord | null>(null)

  React.useEffect(() => {
    if (sessionLoading || role !== "admin") return
    let active = true
    getAdminUsers()
      .then((data) => {
        if (!active) return
        setUsers(data)
        setErrorMsg(null)
      })
      .catch((err: unknown) => {
        if (!active) return
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load users."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [role, sessionLoading])

  const filteredUsers = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.role === roleFilter
      const matchesSearch =
        !q ||
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        (user.businessName || "").toLowerCase().includes(q)
      return matchesRole && matchesSearch
    })
  }, [roleFilter, search, users])

  const handleToggleBlock = async (user: AdminUserRecord) => {
    const nextBlocked = !user.blocked
    setBusyId(user._id)
    try {
      const res = await setUserBlocked(user._id, nextBlocked)
      setUsers((prev) =>
        prev.map((item) =>
          item._id === user._id
            ? { ...item, blocked: res.blocked, blockedAt: res.blockedAt }
            : item
        )
      )
      if (selectedUser?._id === user._id) {
        setSelectedUser({
          ...selectedUser,
          blocked: res.blocked,
          blockedAt: res.blockedAt,
        })
      }
      toast.success(
        res.blocked ? "User has been blocked." : "User has been unblocked."
      )
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update user status."
      )
    } finally {
      setBusyId(null)
    }
  }

  if (sessionLoading || (role === "admin" && loading && users.length === 0 && !errorMsg)) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading registered users...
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
              Only administrators can manage registered platform users.
            </p>
            <Link href="/" className="mt-5">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          Manage Users
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search registered users, filter by role, inspect details, and block or
          unblock accounts.
        </p>
      </div>

      {/* Search & Role Filter */}
      <Card className="rounded-2xl border-border/70 py-0 shadow-xs">
        <CardContent className="grid gap-3 p-3 sm:grid-cols-12 sm:items-center">
          <div className="relative sm:col-span-9">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or business name..."
              className="h-9 pl-9"
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              value={roleFilter}
              onValueChange={(val) => {
                if (val) setRoleFilter(val)
              }}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="vendor">Vendor</SelectItem>
                <SelectItem value="customer">Customer</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {/* Users Table */}
      <Card className="overflow-hidden rounded-2xl border-border/70 py-0 shadow-xs">
        <CardContent className="p-0">
          {filteredUsers.length === 0 ? (
            <p className="py-12 text-center text-xs text-muted-foreground">
              No matching registered users found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/25 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredUsers.map((user) => {
                    const isBusy = busyId === user._id
                    return (
                      <tr key={user._id} className="text-xs">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar size="sm" className="ring-1 ring-border">
                              <AvatarImage
                                src={user.image || undefined}
                                alt={user.name || user.email}
                              />
                              <AvatarFallback className="bg-rose-100 text-[10px] font-semibold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                                {getInitials(user.name, user.email)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground">
                                {user.name || "Unnamed User"}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#881c36] dark:bg-rose-950/50 dark:text-rose-300">
                            {user.role}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          {user.role === "vendor" ? (
                            <span
                              className={cn(
                                "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                                user.isPremium
                                  ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              {user.isPremium ? "Premium" : "Free"}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                              user.blocked
                                ? "bg-red-600 text-white"
                                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                            )}
                          >
                            {user.blocked ? "Blocked" : "Active"}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => setSelectedUser(user)}
                              className="gap-1 rounded-md"
                            >
                              <Eye className="size-3" />
                              <span>View</span>
                            </Button>

                            {user.role !== "admin" &&
                              (user.blocked ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="xs"
                                  disabled={isBusy}
                                  onClick={() => handleToggleBlock(user)}
                                  className="gap-1 rounded-md"
                                >
                                  {isBusy ? (
                                    <Loader2 className="size-3 animate-spin" />
                                  ) : (
                                    <RotateCcw className="size-3" />
                                  )}
                                  <span>Unblock</span>
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  size="xs"
                                  disabled={isBusy}
                                  onClick={() => handleToggleBlock(user)}
                                  className="gap-1 rounded-md bg-red-600 text-white hover:bg-red-700"
                                >
                                  {isBusy ? (
                                    <Loader2 className="size-3 animate-spin" />
                                  ) : (
                                    <Ban className="size-3" />
                                  )}
                                  <span>Block</span>
                                </Button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View User Details Dialog */}
      <Dialog
        open={!!selectedUser}
        onOpenChange={(open) => {
          if (!open) setSelectedUser(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">
              User Account Details
            </DialogTitle>
            <DialogDescription>
              Registered profile and status overview.
            </DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 pb-2">
                <Avatar className="size-12 ring-1 ring-border">
                  <AvatarImage
                    src={selectedUser.image || undefined}
                    alt={selectedUser.name || selectedUser.email}
                  />
                  <AvatarFallback className="bg-rose-100 font-semibold text-rose-800">
                    {getInitials(selectedUser.name, selectedUser.email)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-foreground">
                    {selectedUser.name || "Unnamed User"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedUser.email}
                  </p>
                </div>
              </div>

              <div className="flex justify-between border-b border-border/50 pb-2 text-xs">
                <span className="text-muted-foreground">Role</span>
                <span className="font-medium capitalize">
                  {selectedUser.role}
                </span>
              </div>
              {selectedUser.role === "vendor" && (
                <>
                  <div className="flex justify-between border-b border-border/50 pb-2 text-xs">
                    <span className="text-muted-foreground">Business Name</span>
                    <span className="font-medium">
                      {selectedUser.businessName || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-border/50 pb-2 text-xs">
                    <span className="text-muted-foreground">Plan</span>
                    <span className="font-medium">
                      {selectedUser.isPremium ? "Premium" : "Free"}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-b border-border/50 pb-2 text-xs">
                <span className="text-muted-foreground">Phone</span>
                <span className="font-medium">{selectedUser.phone || "—"}</span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2 text-xs">
                <span className="text-muted-foreground">Location</span>
                <span className="font-medium">
                  {selectedUser.location || "—"}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2 text-xs">
                <span className="text-muted-foreground">Account Status</span>
                <span
                  className={
                    selectedUser.blocked
                      ? "font-semibold text-red-600"
                      : "font-semibold text-emerald-600"
                  }
                >
                  {selectedUser.blocked ? "Blocked" : "Active"}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/50 pb-2 text-xs">
                <span className="text-muted-foreground">Joined</span>
                <span className="font-medium">
                  {formatDate(selectedUser.createdAt)}
                </span>
              </div>
              {selectedUser.bio && (
                <div className="text-xs">
                  <p className="text-muted-foreground">Bio</p>
                  <p className="mt-1 rounded-lg border border-border/60 bg-muted/30 p-2.5 text-foreground/90">
                    {selectedUser.bio}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedUser(null)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
