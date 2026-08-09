"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Building2,
  CalendarCheck,
  User,
  Shield,
  LogOut,
  Heart,
  Clock,
  KeyRound,
  CreditCard,
} from "lucide-react";

import { Separator } from "@/components/ui/separator";
import { useAuthStore } from "@/stores/auth.store";
import { authService } from "@/services/auth.service";
import { useRouter } from "next/navigation";

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/properties", label: "Properties", icon: Building2 },
  { path: "/bookings", label: "Bookings", icon: CalendarCheck },
  { path: "/rented", label: "Rented", icon: KeyRound },
  { path: "/payments", label: "Payments", icon: CreditCard },
  { path: "/wishlist", label: "Wishlist", icon: Heart },
  { path: "/recently-viewed", label: "Recently Viewed", icon: Clock },
  { path: "/profile", label: "Profile", icon: User },
];

const adminItems = [
  { path: "/admin", label: "Admin Panel", icon: Shield },
];

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } finally {
      logout();
      router.push('/');
    }
  };

  return (
    <aside className={cn("flex h-full flex-col border-r border-border/40 bg-background", className)}>
      <div className="flex h-14 items-center gap-2 px-5">
        <Building2 className="h-5 w-5" />
        <span className="text-sm font-semibold">Nestora</span>
      </div>

      <Separator className="opacity-50" />

      {user && (
        <div className="px-5 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">Account</p>
          <p className="mt-0.5 text-sm font-medium truncate">{user.name}</p>
          <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
        </div>
      )}

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {navItems.map((item) => {
          const isActive = item.path === '/dashboard' ? pathname === item.path : pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              href={item.path}
              className={cn(
                "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors",
                isActive
                  ? "bg-primary/10 font-medium text-primary"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        {user?.role === "admin" && (
          <>
            <Separator className="my-2 opacity-50" />
            {adminItems.map((item) => {
              const isActive = item.path === '/dashboard' ? pathname === item.path : pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      <div className="px-3 py-3 border-t border-border/40">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
