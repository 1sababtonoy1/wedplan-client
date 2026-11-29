import Image from "next/image"
import { Compass, Star, MapPin } from "lucide-react"

const MOCK_SERVICES = [
  {
    id: 1,
    title: "Crystal Grand Ballroom & Gardens",
    category: "Venue",
    location: "Hudson Valley, NY",
    rating: 4.9,
    reviews: 128,
    price: "$5,000 - $12,000",
    image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 2,
    title: "Aura Cinematic Wedding Films",
    category: "Photography & Video",
    location: "New York, NY",
    rating: 5.0,
    reviews: 94,
    price: "$3,200 - $6,500",
    image: "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 3,
    title: "Blossom & Vine Floral Couture",
    category: "Florist & Decor",
    location: "Brooklyn, NY",
    rating: 4.8,
    reviews: 76,
    price: "$1,800 - $4,500",
    image: "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 4,
    title: "Velvet Strings Symphony Ensemble",
    category: "Live Music & DJ",
    location: "Manhattan, NY",
    rating: 4.9,
    reviews: 62,
    price: "$1,500 - $3,800",
    image: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=800&q=80",
  },
]

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-border/50 pb-8">
        <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-medium text-sm">
          <Compass className="size-4" />
          <span>Browse Services</span>
        </div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl mt-2">
          Discover Wedding Vendors & Services
        </h1>
        <p className="mt-2 text-muted-foreground text-sm sm:text-base max-w-2xl">
          Browse top-rated venues, photographers, florists, and artists verified
          by WedPlan couples.
        </p>

        {/* Filter Bar */}
        <div className="mt-6 flex flex-wrap gap-2">
          {["All Services", "Venues", "Photographers", "Catering", "Florists", "Music", "Attire"].map(
            (filter, i) => (
              <button
                key={filter}
                className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition-all ${
                  i === 0
                    ? "bg-rose-600 text-white shadow-xs"
                    : "border border-border/70 bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {filter}
              </button>
            )
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {MOCK_SERVICES.map((item) => (
          <div
            key={item.id}
            className="group overflow-hidden rounded-2xl border border-border/60 bg-card shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-muted relative">
              <Image
                src={item.image}
                alt={item.title}
                fill
                unoptimized
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute top-3 left-3 rounded-full bg-background/90 backdrop-blur-xs px-2.5 py-0.5 text-xs font-semibold text-foreground">
                {item.category}
              </span>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-1 text-xs text-amber-500 font-semibold">
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                <span>{item.rating}</span>
                <span className="text-muted-foreground">({item.reviews})</span>
              </div>
              <h3 className="mt-2 font-serif text-base font-bold text-foreground line-clamp-1">
                {item.title}
              </h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3" />
                <span>{item.location}</span>
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Starts at
                </span>
                <span className="text-xs font-bold text-foreground">
                  {item.price}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
