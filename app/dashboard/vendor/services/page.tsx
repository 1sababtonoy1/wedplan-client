"use client"

import * as React from "react"
import Link from "next/link"
import {
  Briefcase,
  Loader2,
  MapPin,
  Pencil,
  PlusCircle,
  Trash2,
} from "lucide-react"
import { useSession } from "@/lib/auth-client"
import { toast } from "sonner"
import {
  deleteJob,
  getJobs,
  updateJob,
  type JobRecord,
} from "@/lib/actions/jobs"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const SERVICE_CATEGORIES = [
  "Photography & Videography",
  "Wedding Venues",
  "Decoration & Florist",
  "Catering Services",
  "Makeup & Styling",
  "Live Music & DJ",
  "Wedding Attire",
]

function getStatusBadge(status?: string) {
  const normalized = (status || "pending").toLowerCase()
  if (normalized === "approved") {
    return {
      label: "Approved",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900",
    }
  }
  if (normalized === "rejected") {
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

export default function VendorServicesPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const vendorEmail = session?.user?.email

  const [services, setServices] = React.useState<JobRecord[]>([])
  const [loading, setLoading] = React.useState(true)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [busyId, setBusyId] = React.useState<string | null>(null)

  // Edit dialog state
  const [editingService, setEditingService] = React.useState<JobRecord | null>(
    null
  )
  // Delete alert dialog state
  const [deletingService, setDeletingService] =
    React.useState<JobRecord | null>(null)
  const [editName, setEditName] = React.useState("")
  const [editCategory, setEditCategory] = React.useState(SERVICE_CATEGORIES[0])
  const [editPrice, setEditPrice] = React.useState("")
  const [editLocation, setEditLocation] = React.useState("")
  const [editDescription, setEditDescription] = React.useState("")
  const [savingEdit, setSavingEdit] = React.useState(false)

  React.useEffect(() => {
    if (sessionLoading) return

    let active = true
    const loadServices = async () => {
      try {
        setLoading(true)
        setErrorMsg(null)
        const data = await getJobs(vendorEmail)
        if (!active) return

        // Filter to logged-in vendor if vendorEmail is stored on records
        const filtered = vendorEmail
          ? data.filter(
              (item) => !item.vendorEmail || item.vendorEmail === vendorEmail
            )
          : data

        setServices(filtered)
      } catch (err: unknown) {
        if (!active) return
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load your services."
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadServices()
    return () => {
      active = false
    }
  }, [vendorEmail, sessionLoading])

  const getServiceId = (service: JobRecord) => service._id || service.id || ""

  const handleToggleActive = async (service: JobRecord, checked: boolean) => {
    const id = getServiceId(service)
    if (!id) return

    setErrorMsg(null)
    setBusyId(id)

    try {
      await updateJob(id, { isActive: checked })
      setServices((prev) =>
        prev.map((item) =>
          getServiceId(item) === id ? { ...item, isActive: checked } : item
        )
      )
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update availability."
      )
    } finally {
      setBusyId(null)
    }
  }

  const openEditDialog = (service: JobRecord) => {
    setEditingService(service)
    setEditName(service.name)
    setEditCategory(service.category || SERVICE_CATEGORIES[0])
    setEditPrice(String(service.price))
    setEditLocation(service.location)
    setEditDescription(service.description)
  }

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editingService) return

    const id = getServiceId(editingService)
    if (!id) return

    setSavingEdit(true)
    setErrorMsg(null)

    const updatedFields = {
      name: editName.trim(),
      category: editCategory,
      price: Number(editPrice),
      location: editLocation.trim(),
      description: editDescription.trim(),
    }

    try {
      await updateJob(id, updatedFields)
      setServices((prev) =>
        prev.map((item) =>
          getServiceId(item) === id ? { ...item, ...updatedFields } : item
        )
      )
      setEditingService(null)
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update service."
      )
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async (service: JobRecord) => {
    const id = getServiceId(service)
    if (!id) return

    setErrorMsg(null)
    setBusyId(id)

    try {
      const result = await deleteJob(id)
      if (
        (typeof result?.deletedCount === "number" && result.deletedCount > 0) ||
        result?.deleted
      ) {
        setServices((prev) => prev.filter((item) => getServiceId(item) !== id))
        toast.success(`"${service.name}" deleted successfully.`)
      }
      setDeletingService(null)
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to delete service."
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setBusyId(null)
    }
  }


  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
            My Wedding Services
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit service packages, track admin approval status, and toggle
            availability.
          </p>
        </div>

        <Link href="/dashboard/vendor/add-service">
          <Button className="gap-1.5 rounded-xl bg-[#881c36] text-white hover:bg-[#72162c]">
            <PlusCircle className="size-4" />
            Add New Service
          </Button>
        </Link>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {/* Services List */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-16 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading your services...
        </div>
      ) : services.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              <Briefcase className="size-5" />
            </div>
            <h2 className="mt-4 font-serif text-lg font-semibold text-foreground">
              No services added yet
            </h2>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Publish your first wedding service package to start receiving
              booking inquiries from couples.
            </p>
            <Link href="/dashboard/vendor/add-service" className="mt-4">
              <Button className="gap-1.5 rounded-xl bg-[#881c36] text-white hover:bg-[#72162c]">
                <PlusCircle className="size-4" />
                Add New Service
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {services.map((service, index) => {
            const id = getServiceId(service) || `${service.name}-${index}`
            const badge = getStatusBadge(service.status)
            const isActive = service.isActive ?? true
            const coverImage = service.images?.[0]
            const isBusy = busyId === id

            return (
              <Card key={id} className="overflow-hidden">
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  {/* Left: Thumbnail + Info */}
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                      {coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={coverImage}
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
                        <h3 className="font-serif text-lg font-bold text-foreground truncate">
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
                        {service.category} &bull; ${service.price}
                      </p>

                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" />
                        <span className="truncate">{service.location}</span>
                      </p>
                    </div>
                  </div>

                  {/* Right: Availability Switch + Edit + Delete */}
                  <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-1.5">
                      <span className="text-xs font-medium text-foreground">
                        {isActive ? "Active" : "Inactive"}
                      </span>
                      <Switch
                        checked={isActive}
                        disabled={isBusy || !getServiceId(service)}
                        onCheckedChange={(checked) =>
                          handleToggleActive(service, checked)
                        }
                        aria-label={`Toggle availability for ${service.name}`}
                      />
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy || !getServiceId(service)}
                      onClick={() => openEditDialog(service)}
                      className="gap-1.5 rounded-lg"
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      disabled={isBusy || !getServiceId(service)}
                      onClick={() => setDeletingService(service)}
                      className="gap-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700"
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Edit Service Dialog */}
      <Dialog
        open={!!editingService}
        onOpenChange={(open) => {
          if (!open) setEditingService(null)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">
              Edit Wedding Service
            </DialogTitle>
            <DialogDescription>
              Update your service package details below.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name">Service Name</Label>
                <Input
                  id="edit-name"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-category">Service Category</Label>
                <Select
                  value={editCategory}
                  onValueChange={(value) => {
                    if (value) setEditCategory(value)
                  }}
                >
                  <SelectTrigger id="edit-category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICE_CATEGORIES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-price">Starting Price (USD)</Label>
                <Input
                  id="edit-price"
                  type="number"
                  min={1}
                  required
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-location">Location / Coverage Area</Label>
                <Input
                  id="edit-location"
                  required
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-description">Service Description</Label>
              <Textarea
                id="edit-description"
                rows={4}
                required
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingService(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingEdit}
                className="bg-[#881c36] text-white hover:bg-[#72162c]"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={!!deletingService}
        onOpenChange={(open) => {
          if (!open && !busyId) setDeletingService(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this service?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {deletingService?.name}
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!busyId}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!busyId}
              onClick={() => {
                if (deletingService) handleDelete(deletingService)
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
