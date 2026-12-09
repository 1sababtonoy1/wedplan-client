"use client"

import * as React from "react"
import { Camera, Crown, Loader2, Save } from "lucide-react"
import { toast } from "sonner"
import { authClient, useSession } from "@/lib/auth-client"
import { getVendorSubscription } from "@/lib/actions/subscription"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"])

export default function ProfileSettingsPage() {
  const { data: session, refetch } = useSession()
  const user = session?.user

  const userRole =
    user?.role === "vendor"
      ? "vendor"
      : user?.role === "admin"
        ? "admin"
        : "customer"

  const roleBadge = {
    customer: {
      label: "Customer",
      className:
        "bg-[#881c36]/10 text-[#881c36] dark:bg-rose-950/60 dark:text-rose-300",
    },
    vendor: {
      label: "Vendor",
      className:
        "bg-amber-500/15 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    },
    admin: {
      label: "Admin",
      className:
        "bg-emerald-500/15 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    },
  }[userRole]

  const [nameDraft, setNameDraft] = React.useState<string | null>(null)
  const [phoneDraft, setPhoneDraft] = React.useState<string | null>(null)
  const [locationDraft, setLocationDraft] = React.useState<string | null>(null)
  const [bioDraft, setBioDraft] = React.useState<string | null>(null)
  const [imageDraft, setImageDraft] = React.useState<string | null>(null)
  const [isUploading, setIsUploading] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [fetchedPremium, setFetchedPremium] = React.useState<boolean | null>(null)

  React.useEffect(() => {
    if (userRole !== "vendor") return
    let active = true
    getVendorSubscription()
      .then((data) => {
        if (active) setFetchedPremium(Boolean(data.isPremium))
      })
      .catch(() => {
        // Fall back to session field
      })
    return () => {
      active = false
    }
  }, [userRole])

  const sessionPremium =
    user?.premium === true ||
    (user?.subscriptionPlan === "premium" &&
      user?.subscriptionStatus === "active")
  const isPremiumVendor =
    userRole === "vendor" && (fetchedPremium ?? sessionPremium)

  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const currentName = nameDraft ?? user?.name ?? ""
  const currentPhone = phoneDraft ?? user?.phone ?? ""
  const currentLocation = locationDraft ?? user?.location ?? ""
  const currentBio = bioDraft ?? user?.bio ?? ""
  const currentImage = imageDraft ?? user?.image ?? ""
  const email = user?.email ?? ""

  let userInitials = "WP"
  if (currentName.trim()) {
    const parts = currentName.trim().split(/\s+/)
    if (parts.length >= 2) {
      userInitials = `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    } else {
      userInitials = currentName.trim().slice(0, 2).toUpperCase()
    }
  }

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Please upload a PNG, JPG, or WebP image.")
      return
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error("Image size must be 5MB or less.")
      return
    }

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append("image", file)

      const res = await fetch("/api/upload/imgbb", {
        method: "POST",
        body: formData,
      })
      const data = (await res.json()) as { url?: string; error?: string }

      if (!res.ok || !data.url) {
        throw new Error(data.error || "Failed to upload photo.")
      }

      setImageDraft(data.url)
      toast.success("Photo uploaded! Click Save Changes to apply.")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to upload photo."
      )
    } finally {
      setIsUploading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    const trimmedName = currentName.trim()
    if (!trimmedName) {
      toast.error("Full name is required.")
      return
    }

    setIsSaving(true)
    try {
      const result = await authClient.updateUser({
        name: trimmedName,
        image: currentImage || undefined,
        phone: currentPhone.trim(),
        location: currentLocation.trim(),
        bio: currentBio.trim(),
      })

      if (result?.error) {
        throw new Error(result.error.message || "Failed to save changes.")
      }

      await refetch?.()
      toast.success("Profile settings saved successfully!")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save profile changes."
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Keep your contact details and profile photo up to date.
        </p>
      </div>

      <Card className="rounded-2xl border-border/70 shadow-xs">
        <CardHeader className="space-y-2 pb-2">
          <CardTitle className="font-serif text-lg font-semibold">
            Profile Settings
          </CardTitle>
          <CardDescription>
            Update your personal details and avatar. Role and subscription
            status are managed securely by the platform.
          </CardDescription>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                roleBadge.className
              )}
            >
              {roleBadge.label}
            </span>
            {isPremiumVendor && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                <Crown className="size-3 text-amber-600" />
                Premium Subscriber
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSave} className="space-y-5">
            {/* Profile Photo */}
            <div className="flex flex-col gap-4 rounded-xl border border-border/70 bg-muted/20 p-4 sm:flex-row sm:items-center">
              <Avatar className="size-16 shrink-0 border border-border/60">
                <AvatarImage
                  src={currentImage || undefined}
                  alt={currentName || "Profile"}
                />
                <AvatarFallback className="bg-[#881c36]/10 text-base font-semibold text-[#881c36]">
                  {userInitials}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">
                  Profile Photo
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg bg-background"
                >
                  {isUploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Camera className="size-4" />
                  )}
                  <span>
                    {isUploading ? "Uploading..." : "Upload New Photo"}
                  </span>
                </Button>
                <p className="text-xs text-muted-foreground">
                  Uploaded securely via ImgBB (PNG, JPG, WebP up to 5MB).
                </p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="full-name">Full Name</Label>
                <Input
                  id="full-name"
                  type="text"
                  value={currentName}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Enter your full name"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email-address">Email Address</Label>
                <Input
                  id="email-address"
                  type="email"
                  disabled
                  value={email}
                  className="cursor-not-allowed bg-muted/50 text-muted-foreground"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone-number">Phone Number</Label>
                <Input
                  id="phone-number"
                  type="tel"
                  value={currentPhone}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder="+1 (555) 123-4567"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="city-location">City / Location</Label>
                <Input
                  id="city-location"
                  type="text"
                  value={currentLocation}
                  onChange={(e) => setLocationDraft(e.target.value)}
                  placeholder="e.g. Napa Valley, CA"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bio-about">Bio / About</Label>
              <Textarea
                id="bio-about"
                rows={4}
                value={currentBio}
                onChange={(e) => setBioDraft(e.target.value)}
                placeholder="Tell couples or vendors a little about yourself..."
              />
            </div>

            <div className="pt-1">
              <Button
                type="submit"
                disabled={isSaving || isUploading}
                className="rounded-lg bg-[#881c36] px-5 text-white hover:bg-[#72162c]"
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                <span>{isSaving ? "Saving..." : "Save Changes"}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
