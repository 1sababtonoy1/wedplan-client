import Link from "next/link"
import { Heart, Mail } from "lucide-react"

const categories = [
  "Photography & Videography",
  "Wedding Venues",
  "Decoration & Florist",
  "Catering Services",
  "Makeup & Styling",
  "Wedding Fashion",
]

export function SiteFooter() {
  return (
    <footer className="home-footer">
      <div className="home-wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="footer-logo">
              <span>
                <Heart fill="currentColor" size={21} />
              </span>
              WedPlan
            </Link>
            <p>
              Curating extraordinary wedding venues, photographers, florists,
              caterers, and bridal stylists so couples can plan their celebration
              with confidence.
            </p>
          </div>
          <div>
            <h3>Navigation</h3>
            <Link href="/">Home</Link>
            <Link href="/services">Browse Services</Link>
            <Link href="/sign-in">Sign In</Link>
            <Link href="/sign-up">Create Account</Link>
            <Link href="/dashboard">Dashboard</Link>
          </div>
          <div>
            <h3>Categories</h3>
            {categories.map((name) => (
              <Link
                key={name}
                href={`/services?category=${encodeURIComponent(name)}`}
              >
                {name}
              </Link>
            ))}
          </div>
          <div>
            <h3>Contact &amp; Connect</h3>
            <a href="mailto:concierge@wedplan.com">
              <Mail size={17} /> concierge@wedplan.com
            </a>
            <p className="social-links">
              <a href="https://instagram.com">Instagram</a>
              <a href="https://pinterest.com">Pinterest</a>
              <a href="https://facebook.com">Facebook</a>
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} WedPlan Wedding Planning Platform. All
            rights reserved.
          </span>
          <span>Made for couples and wedding artisans.</span>
        </div>
      </div>
    </footer>
  )
}
