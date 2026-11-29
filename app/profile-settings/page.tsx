"use client"

import * as React from "react"
import { User, Mail, Save, Camera } from "lucide-react"
import { useSession } from "@/lib/auth-client"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"

export default function ProfileSettingsPage() {
  const { data: session } = useSession()
  const user = session?.user

  const [name, setName] = React.useState("")
  const [saved, setSaved] = React.useState(false)

  // Sync state initially when user loads if name wasn't set
  const initialName = user?.name || ""
  const currentName = name || initialName
  const email = user?.email || ""

  let userInitials = "WP"
  if (currentName) {
    const parts = currentName.trim().split(" ")
    if (parts.length >= 2) {
      userInitials = `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    } else {
      userInitials = currentName.slice(0, 2).toUpperCase()
    }
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border/50 pb-6">
        <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-sm font-medium">
          <User className="size-4" />
          <span>Profile Settings</span>
        </div>
        <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-foreground">
          Account & Profile Information
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your personal details and account preferences
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-border/60 bg-card p-6 sm:p-8 shadow-xs">
        {saved && (
          <div className="mb-6 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            Profile changes saved successfully!
          </div>
        )}

        {/* Avatar Section */}
        <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-border/50">
          <Avatar size="lg" className="size-20 ring-2 ring-rose-200 dark:ring-rose-900">
            <AvatarImage src={user?.image || undefined} alt={currentName || "User"} />
            <AvatarFallback className="bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-semibold text-xl">
              {userInitials}
            </AvatarFallback>
          </Avatar>
          <div className="text-center sm:text-left space-y-1">
            <h3 className="font-semibold text-foreground text-base">
              Profile Photo
            </h3>
            <p className="text-xs text-muted-foreground">
              Shown across your reviews, vendor messages, and the navigation bar.
            </p>
            <Button variant="outline" size="xs" className="mt-2 rounded-full">
              <Camera className="mr-1.5 size-3" />
              Upload Photo
            </Button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <input
                  type="text"
                  value={currentName}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-border/80 bg-background py-2 pl-9 pr-3 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <input
                  type="email"
                  disabled
                  value={email}
                  className="w-full rounded-lg border border-border/80 bg-muted/50 py-2 pl-9 pr-3 text-sm text-muted-foreground cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-border/50">
            <Button
              type="submit"
              className="rounded-full bg-rose-600 hover:bg-rose-700 text-white px-6 shadow-xs"
            >
              <Save className="mr-1.5 size-4" />
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
