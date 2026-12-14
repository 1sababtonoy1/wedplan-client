"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Building2, Camera, Eye, EyeOff, Heart, Loader2, Lock, Mail, User, X } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type AccountRole = "customer" | "vendor"

const MAX_PHOTO_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_PHOTO_TYPES = new Set(["image/png", "image/jpeg", "image/webp"])

function getInitials(name: string) {
  const trimmed = name.trim()
  if (!trimmed) return "WP"
  const parts = trimmed.split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return trimmed.slice(0, 2).toUpperCase()
}

export default function SignUpPage() {
  const router = useRouter()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const [role, setRole] = React.useState<AccountRole>("customer")
  const [imageUrl, setImageUrl] = React.useState<string>("")
  const [previewUrl, setPreviewUrl] = React.useState<string>("")
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false)
  const [photoError, setPhotoError] = React.useState<string | null>(null)

  const [name, setName] = React.useState("")
  const [businessName, setBusinessName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [socialLoading, setSocialLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  React.useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setPhotoError(null)

    if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
      setPhotoError("Please select a PNG, JPG, or WebP image.")
      return
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setPhotoError("Image must be 5MB or smaller.")
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
    setUploadingPhoto(true)

    try {
      const formData = new FormData()
      formData.append("image", file)

      const res = await fetch("/api/upload/imgbb", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()
      const uploadedImageUrl = data?.url

      if (!res.ok || !uploadedImageUrl) {
        setPhotoError(data?.error || "Failed to upload photo to ImgBB.")
        setPreviewUrl("")
        setImageUrl("")
        return
      }

      setImageUrl(uploadedImageUrl)
    } catch (error) {
      setPhotoError(
        error instanceof Error
          ? error.message
          : "Failed to upload photo. You can still create your account without one."
      )
      setPreviewUrl("")
      setImageUrl("")
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleRemovePhoto = () => {
    setImageUrl("")
    setPreviewUrl("")
    setPhotoError(null)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    // Must run before any await, or the browser reloads the page
    e.preventDefault()
    setErrorMsg(null)

    const trimmedName = name.trim()
    if (!trimmedName) {
      setErrorMsg("Please enter your full name.")
      return
    }

    const trimmedBusinessName = businessName.trim()
    if (role === "vendor" && !trimmedBusinessName) {
      setErrorMsg("Please enter your business or studio name.")
      return
    }

    if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      setErrorMsg(
        "Password must be at least 6 characters with 1 uppercase and 1 lowercase letter."
      )
      return
    }

    if (uploadingPhoto) {
      setErrorMsg("Please wait for your profile photo to finish uploading.")
      return
    }

    setLoading(true)

    try {
      const { error } = await authClient.signUp.email({
        name: trimmedName,
        email: email.trim(),
        password,
        signupRole: role,
        ...(role === "vendor" ? { businessName: trimmedBusinessName } : {}),
        ...(imageUrl ? { image: imageUrl } : {}),
        callbackURL: "/",
      })

      if (error) {
        setErrorMsg(error.message || "Failed to create account.")
        setLoading(false)
        return
      }

      router.push("/")
      router.refresh()
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "An unexpected error occurred during sign up."
      setErrorMsg(msg)
      setLoading(false)
    }
  }

  const handleGoogleSignUp = async () => {
    setErrorMsg(null)
    setSocialLoading(true)
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      })
      if (error) {
        setErrorMsg(error.message || "Failed to continue with Google.")
        setSocialLoading(false)
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to continue with Google."
      setErrorMsg(msg)
      setSocialLoading(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="w-full max-w-[460px] space-y-6 rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-lg">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-[#881c36] text-white shadow-xs">
            <Heart className="size-5 fill-white text-white" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">
            Create Your WedPlan Account
          </h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Join as a couple planning your wedding or as a vendor offering curated
            services.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Account Role */}
          <div>
            <label className="block text-xs font-medium text-foreground mb-2">
              Account Role
            </label>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account Role">
              <button
                type="button"
                role="radio"
                aria-checked={role === "customer"}
                onClick={() => setRole("customer")}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                  role === "customer"
                    ? "border-blue-600 bg-rose-50/70 ring-1 ring-blue-600/20 dark:border-rose-400 dark:bg-rose-950/30 dark:ring-rose-400/20"
                    : "border-border/80 bg-background hover:border-border hover:bg-muted/30"
                )}
              >
                <span className="text-sm font-semibold text-foreground">
                  Customer
                </span>
                <span className="mt-0.5 text-xs text-muted-foreground">
                  Plan &amp; book services
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={role === "vendor"}
                onClick={() => setRole("vendor")}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                  role === "vendor"
                    ? "border-blue-600 bg-rose-50/70 ring-1 ring-blue-600/20 dark:border-rose-400 dark:bg-rose-950/30 dark:ring-rose-400/20"
                    : "border-border/80 bg-background hover:border-border hover:bg-muted/30"
                )}
              >
                <span className="text-sm font-semibold text-foreground">
                  Vendor
                </span>
                <span className="mt-0.5 text-xs text-muted-foreground">
                  Publish wedding services
                </span>
              </button>
            </div>
          </div>

          {/* Profile Photo Upload (Optional) */}
          <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <Avatar size="lg" className="size-12 ring-1 ring-rose-200 dark:ring-rose-900">
                  <AvatarImage
                    src={imageUrl || previewUrl || undefined}
                    alt="Profile preview"
                  />
                  <AvatarFallback className="bg-rose-100/80 text-rose-800 dark:bg-rose-950 dark:text-rose-200 font-semibold text-sm">
                    {getInitials(name)}
                  </AvatarFallback>
                </Avatar>
                {(imageUrl || previewUrl) && !uploadingPhoto && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    aria-label="Remove profile photo"
                    className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-background border border-border text-muted-foreground hover:text-foreground shadow-xs cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg bg-background font-medium text-xs sm:text-sm h-8 px-3"
                >
                  {uploadingPhoto ? (
                    <>
                      <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Camera className="mr-1.5 size-3.5 text-muted-foreground" />
                      Upload Profile Photo (Optional)
                    </>
                  )}
                </Button>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Hosted on ImgBB (PNG, JPG, WebP, max 5MB).
                </p>
                {photoError && (
                  <p className="mt-1 text-[11px] text-destructive">{photoError}</p>
                )}
              </div>
            </div>
          </div>

          {/* Full Name */}
          <div>
            <label htmlFor="name" className="block text-xs font-medium text-foreground mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <input
                id="name"
                name="name"
                autoComplete="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Emma Watson"
                className="w-full rounded-lg border border-border/80 bg-background py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
              />
            </div>
          </div>

          {/* Business / Studio Name (Vendor only) */}
          {role === "vendor" && (
            <div>
              <label
                htmlFor="businessName"
                className="block text-xs font-medium text-foreground mb-1.5"
              >
                Business / Studio Name
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <input
                  id="businessName"
                  name="businessName"
                  autoComplete="organization"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Lumiere Wedding Studio"
                  className="w-full rounded-lg border border-border/80 bg-background py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
                />
              </div>
            </div>
          )}

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-foreground mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <input
                id="email"
                name="email"
                autoComplete="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-border/80 bg-background py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-xs font-medium text-foreground mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <input
                id="password"
                name="password"
                autoComplete="new-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 chars, 1 uppercase & 1 lowercase"
                className="w-full rounded-lg border border-border/80 bg-background py-2 pl-9 pr-10 text-sm placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Must be at least 6 characters with 1 uppercase and 1 lowercase letter.
            </p>
          </div>

          <Button
            type="submit"
            disabled={loading || uploadingPhoto || socialLoading}
            className="w-full h-10 rounded-xl bg-[#881c36] hover:bg-[#72162c] text-white font-medium shadow-xs cursor-pointer"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Creating account...
              </span>
            ) : (
              "Create Account"
            )}
          </Button>
        </form>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border/70" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
            <span className="bg-card px-3 text-muted-foreground">
              Or continue with
            </span>
          </div>
        </div>

        {/* Google Sign Up */}
        <Button
          type="button"
          variant="outline"
          disabled={loading || socialLoading}
          onClick={handleGoogleSignUp}
          className="w-full h-10 rounded-xl font-medium gap-2 cursor-pointer"
        >
          {socialLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
          )}
          <span>Continue with Google</span>
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-rose-700 hover:underline dark:text-rose-400"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
