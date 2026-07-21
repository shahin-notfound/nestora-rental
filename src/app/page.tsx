import Link from "next/link";
import { Building2, Search, Shield, ArrowRight, Star, MapPin, Users, ChevronRight } from "lucide-react";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/60 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
            <Building2 className="h-5 w-5" />
            Nestora
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex h-8 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {/* Hero */}
        <section className="relative overflow-hidden border-b">
          {/* Dot pattern background */}
          <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-40" />
          {/* Gradient glow orbs */}
          <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-to-b from-primary/8 to-transparent blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-0 h-[300px] w-[400px] rounded-full bg-gradient-to-t from-chart-2/5 to-transparent blur-3xl" />

          <div className="relative mx-auto max-w-4xl px-4 py-24 text-center sm:py-32 lg:py-40">
            <Link
              href="/properties"
              className="group mb-8 inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background/80 px-3.5 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-sm transition-colors hover:border-foreground/20 hover:text-foreground"
            >
              <span className="flex h-1.5 w-1.5 rounded-full bg-primary" />
              Browse properties across Bangladesh
              <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Find Your Perfect
              <br />
              <span className="bg-gradient-to-r from-foreground to-foreground/50 bg-clip-text text-transparent">
                Rental Home
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Discover, rent, and manage properties effortlessly. Nestora connects renters with verified property owners across Bangladesh.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/register"
                className="group inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90"
              >
                Get Started Free
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/properties"
                className="inline-flex h-10 items-center justify-center rounded-md border border-border/60 bg-background px-5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                Browse Properties
              </Link>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="border-b px-4 py-14">
          <div className="mx-auto grid max-w-4xl gap-8 sm:grid-cols-3">
            {[
              { value: "8", label: "Divisions Covered" },
              { value: "64", label: "Districts Available" },
              { value: "100%", label: "Verified Listings" },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col items-center gap-1 text-center">
                <p className="text-4xl font-bold tracking-tight">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="relative overflow-hidden px-4 py-20 sm:py-24">
          <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-20" />
          <div className="relative mx-auto max-w-5xl">
            <div className="text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Features</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Why Choose Nestora?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                Everything you need to find, rent, and manage properties in Bangladesh.
              </p>
            </div>
            <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Search,
                  title: "Smart Search",
                  description: "Filter by division, district, type, price range, and amenities to find exactly what you need.",
                },
                {
                  icon: Building2,
                  title: "Property Management",
                  description: "List and manage your properties with photos, pricing, availability, and booking tools.",
                },
                {
                  icon: Shield,
                  title: "Verified & Secure",
                  description: "Verified owners, secure payments via bKash, Nagad, and more. Book with confidence.",
                },
                {
                  icon: Star,
                  title: "Reviews & Ratings",
                  description: "Read honest reviews from real tenants. Share your experience to help others decide.",
                },
                {
                  icon: Users,
                  title: "Direct Messaging",
                  description: "Chat directly with property owners. Ask questions, schedule visits, negotiate terms.",
                },
                {
                  icon: MapPin,
                  title: "Nationwide Coverage",
                  description: "Properties across all 8 divisions and 64 districts of Bangladesh at your fingertips.",
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="group relative rounded-xl border border-border/50 bg-card p-6 transition-all hover:border-border hover:shadow-sm"
                >
                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border bg-background text-foreground">
                    <feature.icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t px-4 py-20">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">Ready to find your home?</h2>
            <p className="mt-3 text-muted-foreground">
              Join renters and property owners on Nestora. Free to get started.
            </p>
            <Link
              href="/register"
              className="group mt-8 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90"
            >
              Create Your Account
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t px-4 py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 sm:flex-row sm:justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5" />
            <p>Nestora &copy; {new Date().getFullYear()}</p>
          </div>
          <div className="flex gap-6">
            <Link href="/properties" className="transition-colors hover:text-foreground">Browse</Link>
            <Link href="/login" className="transition-colors hover:text-foreground">Sign In</Link>
            <Link href="/register" className="transition-colors hover:text-foreground">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
