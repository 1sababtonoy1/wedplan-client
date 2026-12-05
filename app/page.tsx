"use client"

import * as React from "react"
import Link from "next/link"
import {
  Sparkles,
  Camera,
  Music,
  MapPin,
  Utensils,
  Flower2,
  ArrowRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSession } from "@/lib/auth-client"

const CATEGORIES = [
  { name: "Venues", value: "Wedding Venues", count: "1,240+ Locations", icon: MapPin },
  {
    name: "Photographers",
    value: "Photography & Videography",
    count: "860+ Studios",
    icon: Camera,
  },
  {
    name: "Catering & Cakes",
    value: "Catering Services",
    count: "540+ Chefs",
    icon: Utensils,
  },
  {
    name: "Florists & Decor",
    value: "Decoration & Florist",
    count: "420+ Designers",
    icon: Flower2,
  },
  { name: "Music & Bands", value: "Live Music & DJ", count: "310+ Artists", icon: Music },
]

export default function HomePage() {
  const { data: session } = useSession()

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/40 bg-gradient-to-b from-rose-50/50 via-background to-background dark:from-rose-950/20 dark:via-background dark:to-background py-16 sm:py-24">
        {/* Subtle decorative glow */}
        <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 -translate-x-1/2 transform-gpu blur-3xl sm:top-[-20rem]">
          <div className="aspect-[1155/678] w-[68rem] bg-gradient-to-tr from-rose-300/30 to-amber-200/30 dark:from-rose-700/10 dark:to-amber-500/10 opacity-70" />
        </div>

        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-200/70 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/50 px-3.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-300 shadow-xs mb-6 backdrop-blur-xs">
            <Sparkles className="size-3.5 text-rose-500" />
            <span>Wedding Planning Reimagined</span>
          </div>

          <h1 className="font-serif text-4xl font-bold tracking-tight text-foreground sm:text-6xl sm:leading-tight">
            Everything you need for your{" "}
            <span className="italic font-serif bg-gradient-to-r from-rose-600 via-pink-600 to-amber-600 dark:from-rose-400 dark:via-pink-300 dark:to-amber-300 bg-clip-text text-transparent">
              unforgettable day
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Discover verified wedding venues, top-tier photographers, catering,
            and decor. Plan stress-free with our seamless all-in-one platform.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/services">
              <Button
                size="lg"
                className="rounded-full bg-rose-600 hover:bg-rose-700 text-white dark:bg-rose-600 dark:hover:bg-rose-500 px-6 font-medium shadow-md transition-all hover:shadow-lg active:scale-95"
              >
                Explore Services
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>

            {!session?.user && (
              <Link href="/sign-up">
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-full px-6 font-medium border-border/80"
                >
                  Create Free Account
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Vendor Categories
              </p>
              <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl mt-1">
                Browse Services by Category
              </h2>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline"
            >
              <span>View all vendors</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon
              return (
                <Link
                  key={cat.name}
                  href={`/services?category=${encodeURIComponent(cat.value)}`}
                  className="group flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-card p-6 text-center transition-all duration-200 hover:-translate-y-1 hover:border-rose-300 dark:hover:border-rose-800 hover:shadow-md"
                >
                  <div className="flex size-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 transition-colors group-hover:bg-rose-600 group-hover:text-white">
                    <Icon className="size-6 transition-transform duration-200 group-hover:scale-110" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-foreground group-hover:text-rose-600 dark:group-hover:text-rose-400">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">{cat.count}</p>
                </Link>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
