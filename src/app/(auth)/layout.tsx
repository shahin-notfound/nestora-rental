import Link from "next/link";
import { Building2, ArrowLeft } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Left - Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-linear-to-br from-primary/90 via-primary to-primary/80 text-primary-foreground">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjA4KSIvPjwvc3ZnPg==')] opacity-60" />
        <Link
          href="/"
          className="absolute top-6 left-6 z-20 inline-flex items-center gap-1.5 text-sm text-primary-foreground/70 hover:text-primary-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
        <div className="relative z-10 flex flex-col items-center justify-center w-full p-12">
          <div className="flex items-center gap-3 mb-8">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
              <Building2 className="h-8 w-8" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight">Nestora</h1>
          </div>
          <p className="text-lg text-primary-foreground/80 text-center max-w-sm leading-relaxed">
            Find your perfect rental property or list your space for tenants across Bangladesh
          </p>
          <div className="mt-12 grid grid-cols-3 gap-6 text-center">
            <div>
              <p className="text-3xl font-bold">500+</p>
              <p className="text-sm text-primary-foreground/70 mt-1">Properties</p>
            </div>
            <div>
              <p className="text-3xl font-bold">64</p>
              <p className="text-sm text-primary-foreground/70 mt-1">Districts</p>
            </div>
            <div>
              <p className="text-3xl font-bold">1K+</p>
              <p className="text-sm text-primary-foreground/70 mt-1">Users</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right - Form Panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
