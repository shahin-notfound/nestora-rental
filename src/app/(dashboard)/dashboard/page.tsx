"use client";

import Link from "next/link";
import {
  Building2,
  CalendarCheck,
  DollarSign,
  Clock,
  ArrowUpRight,
  Eye,
  TrendingUp,
  Users,
  Plus,
  Search,
  Bell,
  MapPin,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth.store";
import { useProperties } from "@/hooks/use-properties";
import { useBookings } from "@/hooks/use-bookings";
import { useVisits } from "@/hooks/use-visits";
import { useNotifications } from "@/hooks/use-notifications";
import { DashboardSkeleton } from "@/components/shared/skeleton-loader";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { BOOKING_STATUS_COLORS } from "@/lib/constants";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: propertiesRes, isLoading: propertiesLoading } = useProperties();
  const { data: bookings, isLoading: bookingsLoading } = useBookings();
  const { data: visits } = useVisits();
  const { data: notifications } = useNotifications();

  if (propertiesLoading || bookingsLoading) return <DashboardSkeleton />;

  const isRenter = user?.role === "renter";
  const isOwner = user?.role === "owner";
  const properties = propertiesRes?.data;
  const totalProperties = properties?.length ?? 0;
  const totalBookings = bookings?.length ?? 0;
  const pendingBookings =
    bookings?.filter((b) => b.status === "pending").length ?? 0;
  const confirmedBookings =
    bookings?.filter((b) => b.status === "confirmed").length ?? 0;
  const completedBookings =
    bookings?.filter((b) => b.status === "completed").length ?? 0;
  const totalRevenue =
    bookings
      ?.filter((b) => b.status === "confirmed" || b.status === "completed")
      .reduce((sum, b) => sum + b.total_price, 0) ?? 0;
  const totalSpent =
    bookings
      ?.filter((b) => b.status === "confirmed" || b.status === "completed")
      .reduce((sum, b) => sum + b.total_price, 0) ?? 0;

  const pendingVisits =
    visits?.filter((v) => v.status === "pending" || v.status === "accepted")
      .length ?? 0;
  const unreadNotifications = notifications?.unread_count ?? 0;

  const upcomingVisits = visits
    ?.filter(
      (v) =>
        (v.status === "accepted" || v.status === "pending") &&
        new Date(v.proposed_date) >= new Date()
    )
    .sort(
      (a, b) =>
        new Date(a.proposed_date).getTime() -
        new Date(b.proposed_date).getTime()
    )
    .slice(0, 3);

  const activeBookings = bookings
    ?.filter((b) => b.status === "confirmed")
    .sort(
      (a, b) =>
        new Date(a.start_date).getTime() - new Date(b.start_date).getTime()
    )
    .slice(0, 3);

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? "Good morning" : greetingHour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {greeting}, {user?.name?.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isRenter
              ? "Here's what's happening with your rentals."
              : "Here's an overview of your properties and business."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isOwner && (
            <Link href="/properties">
              <Button size="sm">
                <Plus className="mr-1.5 h-4 w-4" />
                Add Property
              </Button>
            </Link>
          )}
          {isRenter && (
            <Link href="/properties">
              <Button size="sm">
                <Search className="mr-1.5 h-4 w-4" />
                Browse Properties
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {isRenter ? "Available Properties" : "My Properties"}
                </p>
                <p className="text-2xl font-bold mt-1">{totalProperties}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
                <Building2 className="h-5 w-5 text-blue-500" />
              </div>
            </div>
            {isOwner && (
              <p className="text-xs text-muted-foreground mt-3">
                {properties?.filter((p) => p.is_available).length ?? 0} available
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Total Bookings
                </p>
                <p className="text-2xl font-bold mt-1">{totalBookings}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10">
                <CalendarCheck className="h-5 w-5 text-green-500" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              {confirmedBookings} confirmed &middot; {completedBookings}{" "}
              completed
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Pending Actions
                </p>
                <p className="text-2xl font-bold mt-1">
                  {pendingBookings + pendingVisits}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
                <Clock className="h-5 w-5 text-amber-500" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              {pendingBookings} bookings &middot; {pendingVisits} visits
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {isRenter ? "Total Spent" : "Revenue"}
                </p>
                <p className="text-2xl font-bold mt-1">
                  {formatCurrency(isRenter ? totalSpent : totalRevenue)}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
                <TrendingUp className="h-5 w-5 text-emerald-500" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              From {confirmedBookings + completedBookings} bookings
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Bookings - Takes 2 columns */}
        <Card className="border-border/40 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-semibold">
              Recent Bookings
            </CardTitle>
            <Link
              href="/bookings"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-0.5"
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {!bookings?.length ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="rounded-lg border bg-muted/50 p-3 mb-3">
                  <CalendarCheck className="h-6 w-6 text-muted-foreground/50" />
                </div>
                <p className="text-sm font-medium">No bookings yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {isRenter
                    ? "Browse properties to make your first booking"
                    : "Bookings will appear here once tenants start booking"}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {bookings.slice(0, 5).map((booking) => (
                  <Link
                    key={booking.id}
                    href={`/properties/${booking.property_id}`}
                    className="flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {booking.property_title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(booking.start_date).toLocaleDateString(
                          "en-GB",
                          { day: "numeric", month: "short" }
                        )}{" "}
                        -{" "}
                        {new Date(booking.end_date).toLocaleDateString(
                          "en-GB",
                          { day: "numeric", month: "short", year: "numeric" }
                        )}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">
                        {formatCurrency(booking.total_price)}
                      </p>
                      <Badge
                        className={
                          BOOKING_STATUS_COLORS[booking.status] ?? ""
                        }
                        variant="outline"
                      >
                        {booking.status}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Active Bookings */}
          {activeBookings && activeBookings.length > 0 && (
            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
                  </span>
                  Active Bookings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {activeBookings.map((booking) => (
                  <Link
                    key={booking.id}
                    href={`/properties/${booking.property_id}`}
                    className="block rounded-lg border border-border/40 p-3 hover:bg-muted/50 transition-colors"
                  >
                    <p className="text-sm font-medium truncate">
                      {booking.property_title}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <CalendarCheck className="h-3 w-3" />
                      {new Date(booking.start_date).toLocaleDateString(
                        "en-GB",
                        { day: "numeric", month: "short" }
                      )}{" "}
                      -{" "}
                      {new Date(booking.end_date).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                      })}
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Upcoming Visits */}
          <Card className="border-border/40">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-sm font-semibold">
                Upcoming Visits
              </CardTitle>
              <Link
                href="/bookings"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-0.5"
              >
                View all <ArrowUpRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {!upcomingVisits?.length ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  No upcoming visits
                </p>
              ) : (
                <div className="space-y-3">
                  {upcomingVisits.map((visit) => (
                    <div
                      key={visit.id}
                      className="flex items-start gap-3 rounded-lg border border-border/40 p-3"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <Eye className="h-4 w-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {visit.property_title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {new Date(visit.proposed_date).toLocaleDateString(
                            "en-GB",
                            {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Links */}
          <Card className="border-border/40">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">
                Quick Links
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              <Link
                href="/properties"
                className="flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-sm font-medium hover:bg-muted transition-colors"
              >
                <Building2 className="h-4 w-4 text-muted-foreground" />
                Properties
              </Link>
              <Link
                href="/bookings"
                className="flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-sm font-medium hover:bg-muted transition-colors"
              >
                <CalendarCheck className="h-4 w-4 text-muted-foreground" />
                Bookings
              </Link>
              <Link
                href="/wishlist"
                className="flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-sm font-medium hover:bg-muted transition-colors"
              >
                <Users className="h-4 w-4 text-muted-foreground" />
                Wishlist
              </Link>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-sm font-medium hover:bg-muted transition-colors"
              >
                <Bell className="h-4 w-4 text-muted-foreground" />
                Profile
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
