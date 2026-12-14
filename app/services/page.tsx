"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react"
import { getJobsPaginated, type JobRecord } from "@/lib/actions/jobs"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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

const CATEGORY_ALIASES: Record<string, string> = {
  venues: "Wedding Venues",
  photographers: "Photography & Videography",
  "catering & cakes": "Catering Services",
  "florists & decor": "Decoration & Florist",
  "music & bands": "Live Music & DJ",
}

const VALID_SORTS = new Set(["newest", "price_asc", "price_desc", "oldest"])

function normalizeCategory(raw: string | null): string {
  if (!raw) return "All Categories"
  const trimmed = raw.trim()
  if (CATEGORIES.includes(trimmed)) return trimmed
  const alias = CATEGORY_ALIASES[trimmed.toLowerCase()]
  return alias || "All Categories"
}

function normalizeSort(raw: string | null): string {
  if (!raw) return "newest"
  const trimmed = raw.trim()
  return VALID_SORTS.has(trimmed) ? trimmed : "newest"
}

function getInitials(name?: string) {
  if (!name?.trim()) return "WP"
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

function BrowseServicesContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const queryKey = searchParams.toString()

  const urlSearch = searchParams.get("search") || ""
  const urlCategory = normalizeCategory(searchParams.get("category"))
  const urlLocation = searchParams.get("location") || ""
  const urlSort = normalizeSort(searchParams.get("sort"))
  const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10)
  const urlPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1

  const [services, setServices] = React.useState<JobRecord[]>([])
  const [total, setTotal] = React.useState(0)
  const [totalPages, setTotalPages] = React.useState(1)
  const [loading, setLoading] = React.useState(true)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  // Local text drafts keyed by queryKey so external URL changes automatically sync inputs
  const [searchDraft, setSearchDraft] = React.useState<{
    key: string
    value: string
  } | null>(null)
  const [locationDraft, setLocationDraft] = React.useState<{
    key: string
    value: string
  } | null>(null)

  const searchInput =
    searchDraft?.key === queryKey ? searchDraft.value : urlSearch
  const locationInput =
    locationDraft?.key === queryKey ? locationDraft.value : urlLocation

  const pushSearchParams = React.useCallback(
    (updates: {
      search?: string
      category?: string
      location?: string
      sort?: string
      page?: number
    }) => {
      const params = new URLSearchParams()

      const nextSearch = (updates.search ?? searchInput).trim()
      const nextCategory = updates.category ?? urlCategory
      const nextLocation = (updates.location ?? locationInput).trim()
      const nextSort = updates.sort ?? urlSort
      const nextPage = updates.page ?? 1

      if (nextSearch) params.set("search", nextSearch)
      if (nextCategory && nextCategory !== "All Categories") {
        params.set("category", nextCategory)
      }
      if (nextLocation) params.set("location", nextLocation)
      if (nextSort && nextSort !== "newest") params.set("sort", nextSort)
      if (nextPage > 1) params.set("page", String(nextPage))

      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [locationInput, pathname, router, searchInput, urlCategory, urlSort]
  )

  React.useEffect(() => {
    let active = true
    const loadServices = async () => {
      try {
        setLoading(true)
        setErrorMsg(null)

        const data = await getJobsPaginated({
          search: urlSearch || undefined,
          category: urlCategory !== "All Categories" ? urlCategory : undefined,
          location: urlLocation || undefined,
          sort: urlSort,
          page: urlPage,
          limit: 12,
        })

        if (!active) return
        setServices(data.result)
        setTotal(data.total)
        setTotalPages(Math.max(1, data.totalPages || 1))
      } catch (err: unknown) {
        if (!active) return
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to load wedding services."
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadServices()
    return () => {
      active = false
    }
  }, [urlCategory, urlLocation, urlPage, urlSearch, urlSort])

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    pushSearchParams({
      search: searchInput,
      location: locationInput,
      page: 1,
    })
  }

  const handleResetFilters = () => {
    setSearchDraft(null)
    setLocationDraft(null)
    router.replace(pathname, { scroll: false })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/80 bg-rose-50/80 px-3 py-1 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <Sparkles className="size-3.5 text-rose-600 dark:text-rose-400" />
          <span>Curated Wedding Marketplace</span>
        </div>

        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Browse Wedding Services
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Search verified photographers, dream venues, florists, caterers, and
          stylists. Sign in to view full galleries and send booking requests.
        </p>
      </div>

      {/* Filter / Search Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="mt-8 rounded-2xl border border-border/70 bg-card p-3 shadow-xs"
      >
        <div className="grid gap-2.5 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) =>
                setSearchDraft({ key: queryKey, value: e.target.value })
              }
              placeholder="Search service name or keyword..."
              className="h-9 pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              value={urlCategory}
              onValueChange={(val) => {
                if (val) {
                  pushSearchParams({ category: val, page: 1 })
                }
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

          <div className="relative md:col-span-2">
            <MapPin className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              value={locationInput}
              onChange={(e) =>
                setLocationDraft({ key: queryKey, value: e.target.value })
              }
              placeholder="Filter by city / location..."
              className="h-9 pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <Select
              value={urlSort}
              onValueChange={(val) => {
                if (val) {
                  pushSearchParams({ sort: val, page: 1 })
                }
              }}
            >
              <SelectTrigger className="h-9 w-full">
                <SlidersHorizontal className="mr-1.5 size-3.5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Featured &amp; Newest</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-1">
            <Button
              type="submit"
              className="h-9 w-full rounded-lg bg-[#881c36] text-white hover:bg-[#72162c]"
            >
              Search
            </Button>
          </div>
        </div>
      </form>

      {/* Results Count */}
      <div className="mt-6 text-xs text-muted-foreground">
        Showing {services.length} of {total} approved wedding services
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {/* Services Grid */}
      {loading ? (
        <div className="mt-8 flex items-center justify-center rounded-2xl border border-border/60 bg-card py-20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading wedding services...
        </div>
      ) : services.length === 0 ? (
        <Card className="mt-6">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Briefcase className="size-8 text-muted-foreground/60" />
            <h2 className="mt-3 font-serif text-lg font-semibold text-foreground">
              No matching wedding services found
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search keywords, category, or city filter.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4 rounded-full"
              onClick={handleResetFilters}
            >
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => {
              const id = service._id || service.id || String(index)
              const coverImage = service.images?.[0]
              const vendorDisplay =
                service.vendorName || "WedPlan Verified Vendor"

              return (
                <Link key={id} href={`/services/${id}`} className="group block">
                  <Card className="h-full overflow-hidden border-border/70 py-0 transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
                    {/* Top Image */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                      {coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={coverImage}
                          alt={service.name}
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center bg-rose-50/50 text-rose-400 dark:bg-rose-950/20">
                          <Briefcase className="size-10" />
                        </div>
                      )}

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-background/95 px-2.5 py-0.5 text-[11px] font-medium text-foreground shadow-xs backdrop-blur-xs">
                          {service.category}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/95 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 shadow-xs">
                          <Sparkles className="size-3 text-amber-600" />
                          Featured Partner
                        </span>
                      </div>

                      {/* Price Pill */}
                      <span className="absolute right-3 bottom-3 rounded-full bg-black/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                        ${service.price.toLocaleString()}
                      </span>
                    </div>

                    {/* Body */}
                    <CardContent className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-foreground line-clamp-1 group-hover:text-[#881c36] dark:group-hover:text-rose-400">
                          {service.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="size-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                          <span className="truncate">{service.location}</span>
                        </p>
                        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                          {service.description}
                        </p>
                      </div>

                      {/* Vendor Footer */}
                      <div className="mt-4 flex items-center gap-2.5 border-t border-border/50 pt-3">
                        <Avatar size="sm" className="ring-1 ring-border">
                          <AvatarFallback className="bg-rose-100 text-[10px] font-semibold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                            {getInitials(vendorDisplay)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {vendorDisplay}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Verified Vendor
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={urlPage <= 1}
                onClick={() => pushSearchParams({ page: urlPage - 1 })}
              >
                <ChevronLeft className="size-4" />
                <span>Previous</span>
              </Button>
              <span className="px-3 text-xs text-muted-foreground">
                Page {urlPage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={urlPage >= totalPages}
                onClick={() => pushSearchParams({ page: urlPage + 1 })}
              >
                <span>Next</span>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function ServicesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-20 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" />
            Loading wedding services...
          </div>
        </div>
      }
    >
      <BrowseServicesContent />
    </React.Suspense>
  )
}
