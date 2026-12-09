"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Briefcase,
  Check,
  Loader2,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth-client"
import { getAdminServices } from "@/lib/actions/admin"
import { deleteJob, updateJob, type JobRecord } from "@/lib/actions/jobs"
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
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

const CATEGORIES = [
  "All Categories",
  "Photography & Videography",
  "Wedding Venues",
  "Decoration & Florist",
  "Catering Services",
  "Makeup & Styling",
  "Live Music & DJ",
  "Wedding Attire",
]

function getStatusBadge(status?: string) {
  const s = (status || "pending").toLowerCase()
  if (s === "approved") {
    return {
      label: "Approved",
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
  return {
    label: "Pending",
    className:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900",
  }
}

function AdminManageServicesContent() {
  const searchParams = useSearchParams()
  const initialStatus = searchParams.get("status") || "all"

  const { data: session, isPending: sessionLoading } = useSession()
  const role = session?.user?.role

  const [services, setServices] = React.useState<JobRecord[]>([])
  const [loading, setLoading] = React.useState(true)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState(
    ["all", "pending", "approved", "rejected"].includes(initialStatus)
      ? initialStatus
      : "all"
  )
  const [categoryFilter, setCategoryFilter] = React.useState("All Categories")
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [deletingService, setDeletingService] =
    React.useState<JobRecord | null>(null)

  React.useEffect(() => {
    if (sessionLoading || role !== "admin") return
    let active = true
    getAdminServices()
      .then((data) => {
        if (!active) return
        setServices(data)
        setErrorMsg(null)
      })
      .catch((err: unknown) => {
        if (!active) return
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load services."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [role, sessionLoading])

  const filteredServices = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return services.filter((service) => {
      const normalizedStatus = (service.status || "pending").toLowerCase()
      const matchesStatus =
        statusFilter === "all" || normalizedStatus === statusFilter
      const matchesCategory =
        categoryFilter === "All Categories" ||
        service.category === categoryFilter
      const matchesSearch =
        !q ||
        service.name.toLowerCase().includes(q) ||
        service.location.toLowerCase().includes(q) ||
        (service.vendorName || "").toLowerCase().includes(q) ||
        (service.vendorEmail || "").toLowerCase().includes(q)
      return matchesStatus && matchesCategory && matchesSearch
    })
  }, [categoryFilter, search, services, statusFilter])

  const handleStatusChange = async (
    service: JobRecord,
    nextStatus: "approved" | "rejected"
  ) => {
    const id = service._id || service.id
    if (!id) return
    setBusyId(id)
    try {
      const updated = await updateJob(id, { status: nextStatus })
      setServices((prev) =>
        prev.map((item) =>
          (item._id || item.id) === id
            ? { ...item, status: updated.status }
            : item
        )
      )
      toast.success(
        nextStatus === "approved"
          ? `"${service.name}" approved and published.`
          : `"${service.name}" rejected.`
      )
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update service status."
      )
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleActive = async (service: JobRecord, nextActive: boolean) => {
    const id = service._id || service.id
    if (!id) return
    setBusyId(id)
    try {
      const updated = await updateJob(id, { isActive: nextActive })
      setServices((prev) =>
        prev.map((item) =>
          (item._id || item.id) === id
            ? { ...item, isActive: updated.isActive }
            : item
        )
      )
      toast.success(
        nextActive
          ? `"${service.name}" is now active.`
          : `"${service.name}" paused.`
      )
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to toggle service visibility."
      )
    } finally {
      setBusyId(null)
    }
  }

  const handleDeleteService = async (service: JobRecord) => {
    const id = service._id || service.id
    if (!id) return
    setBusyId(id)
    try {
      await deleteJob(id)
      setServices((prev) =>
        prev.filter((item) => (item._id || item.id) !== id)
      )
      setDeletingService(null)
      toast.success(`"${service.name}" deleted.`)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete service."
      )
    } finally {
      setBusyId(null)
    }
  }

  if (
    sessionLoading ||
    (role === "admin" && loading && services.length === 0 && !errorMsg)
  ) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading submitted services...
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
              Only administrators can moderate and approve wedding services.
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
          Manage Wedding Services
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Approve pending vendor submissions, moderate published services, or
          remove inappropriate listings.
        </p>
      </div>

      {/* Search & Filters */}
      <Card className="rounded-2xl border-border/70 py-0 shadow-xs">
        <CardContent className="grid gap-3 p-3 sm:grid-cols-12 sm:items-center">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by service name or location..."
              className="h-9 pl-9"
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                if (val) setStatusFilter(val)
              }}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                if (val) setCategoryFilter(val)
              }}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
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

      {filteredServices.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-14 text-center">
            <Briefcase className="size-8 text-muted-foreground/60" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No matching wedding services found
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Adjust your search keyword, status, or category filter.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredServices.map((service, idx) => {
            const id = service._id || service.id || String(idx)
            const status = (service.status || "pending").toLowerCase()
            const badge = getStatusBadge(status)
            const isBusy = busyId === id
            const cover = service.images?.[0]

            return (
              <Card
                key={id}
                className="overflow-hidden rounded-2xl border-border/70 py-0 shadow-xs"
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cover}
                          alt={service.name}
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
                        <h3 className="truncate font-serif text-base font-bold text-foreground">
                          {service.name}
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
                        {service.category} &bull; ${service.price.toLocaleString()}{" "}
                        &bull; {service.location}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        Vendor: {service.vendorName || "WedPlan Vendor"}{" "}
                        {service.vendorEmail ? `(${service.vendorEmail})` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                    {status !== "approved" && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(service, "approved")}
                        className="gap-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Check className="size-3.5" />
                        <span>Approve</span>
                      </Button>
                    )}

                    {status !== "rejected" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(service, "rejected")}
                        className="gap-1 rounded-lg"
                      >
                        <X className="size-3.5" />
                        <span>Reject</span>
                      </Button>
                    )}

                    {status === "approved" && (
                      <div className="flex items-center gap-2 rounded-lg border border-border/70 px-2.5 py-1.5">
                        <span className="text-xs text-muted-foreground">
                          {service.isActive !== false ? "Active" : "Paused"}
                        </span>
                        <Switch
                          checked={service.isActive !== false}
                          disabled={isBusy}
                          onCheckedChange={(checked) =>
                            handleToggleActive(service, checked)
                          }
                          aria-label={`Toggle active state for ${service.name}`}
                        />
                      </div>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setDeletingService(service)}
                      className="gap-1 rounded-lg bg-red-600 text-white hover:bg-red-700"
                    >
                      <Trash2 className="size-3.5" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deletingService}
        onOpenChange={(open) => {
          if (!open && !busyId) setDeletingService(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete wedding service?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove{" "}
              <span className="font-medium text-foreground">
                {deletingService?.name}
              </span>{" "}
              from the marketplace.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!busyId}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!busyId}
              onClick={() => {
                if (deletingService) handleDeleteService(deletingService)
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {busyId ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default function AdminManageServicesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-20 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" />
            Loading services...
          </div>
        </div>
      }
    >
      <AdminManageServicesContent />
    </React.Suspense>
  )
}
