"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight, BadgeCheck, Camera, CheckCircle2, Flower2, Heart, Mail,
  MapPin, Quote, Search, ShieldCheck, Sparkles, Utensils, WandSparkles,
} from "lucide-react"
import { getJobsPaginated, type JobRecord } from "@/lib/actions/jobs"
import { useSession } from "@/lib/auth-client"

const categories = [
  { name: "Photography & Videography", note: "Cinematic Capture", image: "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1000&q=85", icon: Camera },
  { name: "Wedding Venues", note: "Curated Spaces", image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=85", icon: MapPin },
  { name: "Decoration & Florist", note: "Botanical Artistry", image: "https://images.unsplash.com/photo-1507504031003-b417219a0?auto=format&fit=crop&w=1000&q=85", icon: Flower2 },
  { name: "Catering Services", note: "Culinary Excellence", image: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=85", icon: Utensils },
  { name: "Makeup & Styling", note: "Bridal Glamour", image: "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=1000&q=85", icon: WandSparkles },
  { name: "Wedding Fashion", note: "Atelier Couture", image: "https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=1000&q=85", icon: Heart },
]

const promises = [
  ["Curated & Admin-Vetted Vendors", "Every wedding service is reviewed before it appears publicly, so you can plan with confidence."],
  ["Transparent Pricing & Direct Requests", "Compare rates, explore by destination, and send date-specific booking requests."],
  ["Dedicated Role Dashboards", "Keep bookings and service details organized in one convenient place."],
  ["Premium Vendor Benefits", "Discover standout wedding professionals and featured services."],
]

const stories = [
  ["WedPlan helped us find our dream venue, floral designer, and photographer in one place. It made planning feel joyful again.", "Sophia & Liam", "Napa Valley, CA"],
  ["Comparing vendors by location and price saved us weeks of back-and-forth. We found a team that understood our vision.", "Amara & Daniel", "Austin, TX"],
  ["From bridal styling to catering, we discovered talented local artisans for every part of our celebration.", "Clara & Ethan", "Charleston, SC"],
]

function price(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value)
}

function serviceImage(service: JobRecord) {
  return service.images?.[0] || "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=85"
}

export default function HomePage() {
  const { data: session } = useSession()
  const [services, setServices] = React.useState<JobRecord[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let active = true
    getJobsPaginated({ limit: 6, sort: "newest" })
      .then((data) => { if (active) setServices(data.result.slice(0, 6)) })
      .catch(() => { if (active) setServices([]) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-shade" />
        <div className="home-wrap hero-grid">
          <div className="hero-copy reveal-up">
            <div className="hero-kicker"><Sparkles size={16} /> Trusted by Couples & Wedding Artisans</div>
            <h1>Craft Your <em>Unforgettable</em> Wedding Celebration</h1>
            <p>Discover thoughtful wedding services, compare transparent pricing, and bring your celebration together with trusted local professionals.</p>
            <div className="hero-actions">
              <Link className="button-gold" href="/services"><Search size={20} /> Explore Wedding Services</Link>
              {!session?.user && <Link className="button-glass" href="/sign-up">Join as a Vendor</Link>}
            </div>
            <div className="hero-stats"><div><b>6+</b><span>Curated Categories</span></div><div><b>Vetted</b><span>Reviewed Listings</span></div><div><b>Direct</b><span>Booking Requests</span></div></div>
          </div>
          <div className="hero-photo-wrap reveal-up delay-1">
            <img className="hero-photo" fetchPriority="high" decoding="async" src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=85" alt="Romantic outdoor wedding ceremony" />
            <div className="verified-float"><span><ShieldCheck /></span><div><b>Wedding Pros You Can Trust</b><small>Reviewed before going live</small></div></div>
          </div>
        </div>
      </section>

      <section className="home-section" id="featured-services">
        <div className="home-wrap">
          <div className="section-heading split-heading"><div><label>CURATED SHOWCASE</label><h2>Featured Wedding Services</h2><p>Explore approved, active wedding services from our creative partners.</p></div><Link className="button-outline" href="/services">View All Services <ArrowRight size={18} /></Link></div>
          {loading ? <div className="service-grid">{Array.from({ length: 6 }, (_, i) => <div className="service-skeleton" key={i} />)}</div> : services.length ? <div className="service-grid">{services.map((service, i) => <article className="service-card reveal-up" key={service._id || service.id || i} style={{ animationDelay: `${i * 40}ms` }}>
            <div className="service-cover"><img src={serviceImage(service)} alt={service.name} loading="lazy" decoding="async" /><span className="category-pill">{service.category}</span><b className="price-pill">{price(service.price)}</b></div>
            <div className="service-content"><h3 title={service.name}>{service.name}</h3><p className="service-place"><MapPin size={16} /> {service.location}</p><p className="service-description">{service.description || "A thoughtful touch to make your wedding day unforgettable."}</p><div className="vendor-row"><span className="vendor-avatar">{(service.vendorName || "W").slice(0, 1).toUpperCase()}</span><div><b>{service.vendorName || "Wedding Vendor"}</b><small>{service.vendorEmail || "Verified wedding professional"}</small></div><BadgeCheck className="vendor-check" size={18} /></div><Link className="service-link" href={`/services/${service._id || service.id}`}>View Details <ArrowRight size={18} /></Link></div>
          </article>)}</div> : <div className="empty-services"><Heart size={25} /><h3>New wedding services are on their way</h3><p>Browse the marketplace to see all currently available services.</p><Link href="/services">Explore services <ArrowRight size={16} /></Link></div>}
        </div>
      </section>

      <section className="home-section category-section"><div className="home-wrap"><div className="section-heading centered-heading"><label>EXPLORE BY SPECIALTY</label><h2>Wedding Service Categories</h2><p>Find the right people to make every part of your celebration feel like you.</p></div><div className="category-grid">{categories.map(({ name, note, image, icon: Icon }, i) => <Link className="category-card reveal-up" style={{ animationDelay: `${i * 40}ms` }} key={name} href={`/services?category=${encodeURIComponent(name)}`}><img src={image} alt="" loading="lazy" decoding="async" /><span className="category-overlay" /><span className="category-note"><Icon size={14} /> {note}</span><span className="category-title">{name}<ArrowRight size={18} /></span></Link>)}</div></div></section>

      <section className="home-section promise-section"><div className="home-wrap promise-grid"><div><label>THE WEDPLAN PROMISE</label><h2>Why Choose WedPlan?</h2><p className="promise-intro">A thoughtful marketplace for couples and wedding professionals, bringing discovery, trust, and planning into one place.</p><div className="promise-cards">{promises.map(([title, description]) => <article className="promise-card" key={title}><CheckCircle2 size={22} /><h3>{title}</h3><p>{description}</p></article>)}</div></div><aside className="how-card"><span className="how-label">FOR EVERY CELEBRATION</span><h2>Your wedding, thoughtfully planned.</h2><p>Start with inspiration, find services that fit your plans, and keep every request in view.</p>{[["01", "Discover curated services", "Explore approved professionals by category, place, and budget."], ["02", "Send a booking request", "Share your date and details directly with your chosen vendor."], ["03", "Keep plans in one place", "Follow your requests from your dashboard as the day gets closer."]].map(([num, title, text]) => <div className="how-step" key={num}><b>{num}</b><div><strong>{title}</strong><p>{text}</p></div></div>)}</aside></div></section>

      <section className="home-section stories-section"><div className="home-wrap"><div className="section-heading centered-heading"><label>LOVE NOTES</label><h2>Stories From Happy Couples</h2></div><div className="story-grid">{stories.map(([quote, name, place]) => <article className="story-card" key={name}><Quote className="quote-mark" size={27} /><p>“{quote}”</p><div><b>{name}</b><span>{place}</span></div></article>)}</div></div></section>

      <footer className="home-footer"><div className="home-wrap"><div className="footer-grid"><div className="footer-brand"><Link href="/" className="footer-logo"><span><Heart fill="currentColor" size={21} /></span> WedPlan</Link><p>Curating extraordinary wedding venues, photographers, florists, caterers, and bridal stylists so couples can plan their celebration with confidence.</p></div><div><h3>Navigation</h3><Link href="/">Home</Link><Link href="/services">Browse Services</Link><Link href="/sign-in">Sign In</Link><Link href="/sign-up">Create Account</Link><Link href="/dashboard">Dashboard</Link></div><div><h3>Categories</h3>{categories.map(({ name }) => <Link key={name} href={`/services?category=${encodeURIComponent(name)}`}>{name}</Link>)}</div><div><h3>Contact & Connect</h3><a href="mailto:concierge@wedplan.com"><Mail size={17} /> concierge@wedplan.com</a><p className="social-links"><a href="https://instagram.com">Instagram</a><a href="https://pinterest.com">Pinterest</a><a href="https://facebook.com">Facebook</a></p></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} WedPlan Wedding Planning Platform. All rights reserved.</span><span>Made for couples and wedding artisans.</span></div></div></footer>
    </div>
  )
}
