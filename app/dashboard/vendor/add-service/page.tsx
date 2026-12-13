"use client"

import * as React from "react"
import Link from "next/link"
import { Crown, ImagePlus, Loader2, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useSession } from "@/lib/auth-client"
import { toast } from "sonner"
import { createJob, type JobFormData } from "@/lib/actions/jobs"
import {
  getVendorSubscription,
  type VendorSubscriptionSummary,
} from "@/lib/actions/subscription"

const SERVICE_CATEGORIES = [
  "Photography & Videography",
  "Wedding Venues",
  "Decoration & Florist",
  "Catering Services",
  "Makeup & Styling",
  "Live Music & DJ",
  "Wedding Attire",
]

const MAX_IMAGES = 6

export default function AddServicePage() {
  const { data: session } = useSession()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const [name, setName] = React.useState("")
  const [category, setCategory] = React.useState(SERVICE_CATEGORIES[0])
  const [price, setPrice] = React.useState("")
  const [location, setLocation] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [images, setImages] = React.useState<string[]>([])

  const [uploading, setUploading] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null)
  const [subscription, setSubscription] =
    React.useState<VendorSubscriptionSummary | null>(null)

  const refreshSubscription = React.useCallback(async () => {
    try {
      const data = await getVendorSubscription()
      setSubscription(data)
    } catch {
      // Ignore if session isn't ready
    }
  }, [])

  React.useEffect(() => {
    if (session?.user?.role !== "vendor") return
    let active = true
    getVendorSubscription()
      .then((data) => {
        if (active) setSubscription(data)
      })
      .catch(() => {
        // Ignore if session isn't ready
      })
    return () => {
      active = false
    }
  }, [session?.user?.role])

  const sessionPremium =
    session?.user?.premium === true ||
    (session?.user?.subscriptionPlan === "premium" &&
      session?.user?.subscriptionStatus === "active")
  const reachedFreeLimit =
    subscription !== null &&
    !subscription.isPremium &&
    !sessionPremium &&
    subscription.activeServicesCount >= subscription.freeLimit

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ""
    if (files.length === 0) return

    setErrorMsg(null)

    const remaining = MAX_IMAGES - images.length
    if (remaining <= 0) {
      setErrorMsg(`You can upload a maximum of ${MAX_IMAGES} images.`)
      return
    }

    const filesToUpload = files.slice(0, remaining)
    setUploading(true)

    try {
      const uploadedUrls: string[] = []

      for (const file of filesToUpload) {
        const formData = new FormData()
        formData.append("image", file)

        const res = await fetch("/api/upload/imgbb", {
          method: "POST",
          body: formData,
        })
        const data = await res.json()

        if (!res.ok || !data?.url) {
          throw new Error(data?.error || "Failed to upload image.")
        }

        uploadedUrls.push(data.url)
      }

      setImages((prev) => [...prev, ...uploadedUrls])
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to upload image."
      setErrorMsg(msg)
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    if (!name.trim() || !category || !price || !location.trim() || !description.trim()) {
      setErrorMsg("Please fill in all required fields.")
      return
    }

    setSubmitting(true)

    const serviceData: JobFormData = {
      name: name.trim(),
      category,
      price: Number(price),
      location: location.trim(),
      description: description.trim(),
      images,
      status: "pending",
      isActive: true,
      vendorId: session?.user?.id,
      vendorEmail: session?.user?.email,
      vendorName: session?.user?.name,
    }

    try {
      await createJob(serviceData)

      const msg = `"${serviceData.name}" submitted! Status is set to Pending until reviewed by an admin.`
      setSuccessMsg(msg)
      toast.success(msg)

      setName("")
      setCategory(SERVICE_CATEGORIES[0])
      setPrice("")
      setLocation("")
      setDescription("")
      setImages([])
      await refreshSubscription()
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to submit service."
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
            Add New Wedding Service
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Publish a new wedding package. Submissions start as Pending until
            reviewed by an administrator.
          </p>
        </div>
        {subscription && (
          <span className="w-fit rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-foreground">
            {subscription.isPremium
              ? `Premium Plan • ${subscription.activeServicesCount} Active Services`
              : `Free Plan • ${subscription.activeServicesCount} / ${subscription.freeLimit} Active Services`}
          </span>
        )}
      </div>

      {reachedFreeLimit && (
        <Card className="border-amber-300/80 bg-amber-50/40 dark:border-amber-900/60 dark:bg-amber-950/15">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="flex items-center gap-2 font-serif text-base font-semibold text-foreground">
                <Crown className="size-4 text-amber-500" />
                <span>Free Plan Limit Reached ({subscription?.freeLimit}/{subscription?.freeLimit} Services)</span>
              </p>
              <p className="text-xs text-muted-foreground">
                You are offering {subscription?.activeServicesCount} active services.
                Upgrade to WedPlan Premium to publish more than {subscription?.freeLimit} services.
              </p>
            </div>
            <Link href="/dashboard/vendor/subscription" className="shrink-0">
              <Button className="gap-1.5 rounded-lg bg-[#881c36] text-white hover:bg-[#72162c]">
                <Crown className="size-4" />
                <span>Upgrade to Premium</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-lg">Service Details</CardTitle>
          <CardDescription>
            Provide clear pricing, location coverage, and high-resolution
            photographs.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300"
            >
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="service-name">Service Name</Label>
                <Input
                  id="service-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Wedding Photography"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="service-category">Service Category</Label>
                <Select
                  value={category}
                  onValueChange={(value) => {
                    if (value) setCategory(value)
                  }}
                >
                  <SelectTrigger id="service-category" className="w-full">
                    <SelectValue placeholder="Select a category" />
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
                <Label htmlFor="service-price">Starting Price (USD)</Label>
                <Input
                  id="service-price"
                  type="number"
                  min={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="service-location">Location / Coverage Area</Label>
                <Input
                  id="service-location"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="New York, NY"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="service-description">Service Description</Label>
              <Textarea
                id="service-description"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your wedding package, deliverables, and experience..."
              />
            </div>

            <div className="space-y-2">
              <Label>
                Service Images (Optional, up to {MAX_IMAGES} files, uploaded to ImgBB)
              </Label>

              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploading || images.length >= MAX_IMAGES}
                  onClick={() => fileInputRef.current?.click()}
                  className="gap-2 bg-rose-50/70 text-rose-800 hover:bg-rose-100/70 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <ImagePlus className="size-4" />
                      Select Image Files
                    </>
                  )}
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">
                  PNG, JPG, or WebP up to 5MB each. First image is used as the
                  cover.
                </p>
              </div>

              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {images.map((url, index) => (
                    <div
                      key={`${url}-${index}`}
                      className="group relative aspect-video overflow-hidden rounded-lg border border-border bg-muted"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Service preview ${index + 1}`}
                        className="size-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(index)}
                        aria-label={`Remove image ${index + 1}`}
                        className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-md bg-black/70 text-white hover:bg-black cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="submit"
              disabled={submitting || uploading || reachedFreeLimit}
              className="bg-[#881c36] text-white hover:bg-[#72162c]"
            >
              {reachedFreeLimit
                ? "Upgrade Required to Add More"
                : submitting
                  ? "Submitting..."
                  : "Submit Service for Review"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
