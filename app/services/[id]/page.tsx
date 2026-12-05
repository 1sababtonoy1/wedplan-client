"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Loader2,
  MapPin,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth-client"
import { getJobById, type JobRecord } from "@/lib/actions/jobs"
import { createBooking } from "@/lib/actions/bookings"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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

export default function ServiceDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { data: session } = useSession()

  const serviceId = params?.id || ""

  const [service, setService] = React.useState<JobRecord | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [selectedImageIdx, setSelectedImageIdx] = React.useState(0)

  // Booking request form state
  const [eventDate, setEventDate] = React.useState("")
  const [eventLocation, setEventLocation] = React.useState("")
  const [message, setMessage] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (!serviceId) return
    let active = true

    const loadService = async () => {
      try {
        setLoading(true)
        setErrorMsg(null)
        const data = await getJobById(serviceId)
        if (!active) return
        setService(data)
      } catch (err: unknown) {
        if (!active) return
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load service details."
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadService()
    return () => {
      active = false
    }
  }, [serviceId])

  const handleBookingSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!session?.user?.email) {
      toast.error("Please sign in to send a booking request.")
      router.push("/sign-in")
      return
    }

    if (!service) return

    if (!eventDate || !eventLocation.trim()) {
      toast.error("Please enter both your event date and venue location.")
      return
    }

    setSubmitting(true)
    try {
      await createBooking({
        serviceId: service._id || service.id || serviceId,
        serviceName: service.name,
        serviceCategory: service.category,
        servicePrice: service.price,
        serviceImage: service.images?.[0] || "",
        vendorName: service.vendorName || "WedPlan Verified Vendor",
        vendorEmail: service.vendorEmail || "",
        vendorId: service.vendorId || "",
        customerId: session.user.id,
        customerName: session.user.name || "",
        customerEmail: session.user.email,
        eventDate,
        eventLocation: eventLocation.trim(),
        message: message.trim(),
      })

      toast.success("Booking request sent! Track it in My Bookings.")
      setEventDate("")
      setEventLocation("")
      setMessage("")
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send booking request."
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-24 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" />
        Loading service details...
      </div>
    )
  }

  if (errorMsg || !service) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-serif text-2xl font-bold text-foreground">
          Service not found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {errorMsg || "This wedding service may no longer be available."}
        </p>
        <Link href="/services" className="mt-6 inline-block">
          <Button variant="outline" className="gap-1.5 rounded-full">
            <ArrowLeft className="size-4" />
            Back to Browse Services
          </Button>
        </Link>
      </div>
    )
  }

  const images = service.images?.length ? service.images : []
  const activeImage = images[selectedImageIdx] || images[0]
  const vendorDisplay = service.vendorName || "WedPlan Verified Vendor"

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/services"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        <span>Back to Browse Services</span>
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Gallery + Details */}
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border/70 bg-muted">
              {activeImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeImage}
                  alt={service.name}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground">
                  <Briefcase className="size-12" />
                </div>
              )}

              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-background/95 px-3 py-1 text-xs font-medium text-foreground shadow-xs">
                  {service.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/95 px-3 py-1 text-xs font-medium text-amber-900 shadow-xs">
                  <Sparkles className="size-3.5 text-amber-600" />
                  Premium Vendor
                </span>
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                      idx === selectedImageIdx
                        ? "border-[#881c36]"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`${service.name} ${idx + 1}`}
                      className="size-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Service Info Card */}
          <Card>
            <CardContent className="space-y-5 p-6">
              <div>
                <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {service.name}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5 text-rose-600 dark:text-rose-400" />
                    {service.location}
                  </span>
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-[#881c36] dark:bg-rose-950/50 dark:text-rose-300">
                    Starting at ${service.price.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="border-t border-border/50 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  About This Service
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-foreground/90 whitespace-pre-line">
                  {service.description}
                </p>
              </div>

              <div className="flex items-center gap-3 border-t border-border/50 pt-4">
                <Avatar className="ring-1 ring-border">
                  <AvatarFallback className="bg-rose-100 text-xs font-semibold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                    {vendorDisplay.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {vendorDisplay}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {service.vendorEmail || "Verified WedPlan Partner"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Request a Booking Card */}
        <div className="lg:col-span-5">
          <Card className="sticky top-20 shadow-sm">
            <CardHeader>
              <CardTitle className="font-serif text-xl">
                Request a Booking
              </CardTitle>
              <CardDescription>
                Reserve this vendor for your wedding date and share celebration
                details.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="event-date">Event Date</Label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                      id="event-date"
                      type="date"
                      required
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="h-9 pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="event-location">Event Location / Venue</Label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                      id="event-location"
                      required
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      placeholder="e.g. Meadowood Estate, Napa, CA"
                      className="h-9 pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="booking-message">
                    Additional Message (Optional)
                  </Label>
                  <Textarea
                    id="booking-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your guest count, timeline, or special preferences..."
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-10 w-full rounded-xl bg-[#881c36] text-white hover:bg-[#72162c]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Sending Request...
                    </>
                  ) : (
                    "Send Booking Request"
                  )}
                </Button>

                {!session?.user && (
                  <p className="text-center text-xs text-muted-foreground">
                    You&apos;ll be asked to{" "}
                    <Link
                      href="/sign-in"
                      className="font-medium text-[#881c36] hover:underline dark:text-rose-400"
                    >
                      sign in
                    </Link>{" "}
                    before submitting a booking inquiry.
                  </p>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
