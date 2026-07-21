"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Eye,
  MapPin,
  MessageSquare,
  Calendar,
  CreditCard,
  Loader2,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  User,
  Phone,

  ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBookings, useUpdateBookingStatus } from "@/hooks/use-bookings";
import { useVisits, useUpdateVisitStatus } from "@/hooks/use-visits";
import { useCreatePayment } from "@/hooks/use-payments";
import { useAuthStore } from "@/stores/auth.store";
import { BookingListSkeleton } from "@/components/shared/skeleton-loader";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusTimeline } from "@/components/bookings/status-timeline";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  BOOKING_STATUS_COLORS,
  VISIT_STATUS_COLORS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants";
import type { PaymentMethod } from "@/types";

function getDaysDiff(start: string, end: string) {
  return Math.max(
    1,
    Math.ceil(
      (new Date(end).getTime() - new Date(start).getTime()) /
        (1000 * 60 * 60 * 24)
    )
  );
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function formatDateFull(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const STATUS_ICONS = {
  pending: Clock,
  confirmed: CheckCircle2,
  completed: CalendarCheck,
  cancelled: XCircle,
};

export default function BookingsPage() {
  const { user } = useAuthStore();
  const isOwnerOrAdmin = user?.role === "owner" || user?.role === "admin";
  const [tab, setTab] = useState<"bookings" | "visits">("bookings");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: bookings, isLoading: bLoading } = useBookings();
  const { data: visits, isLoading: vLoading } = useVisits();
  const updateBookingStatus = useUpdateBookingStatus();
  const updateVisitStatus = useUpdateVisitStatus();

  const [cancelDialog, setCancelDialog] = useState<{
    id: string;
    type: "booking" | "visit";
  } | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const createPayment = useCreatePayment();
  const [payDialog, setPayDialog] = useState<{
    bookingId: string;
    amount: number;
  } | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("bkash");
  const [payTxnId, setPayTxnId] = useState("");

  const [rescheduleDialog, setRescheduleDialog] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleNote, setRescheduleNote] = useState("");

  const handleCancel = () => {
    if (!cancelDialog) return;
    if (cancelDialog.type === "booking") {
      updateBookingStatus.mutate(
        {
          id: cancelDialog.id,
          status: "cancelled",
          cancellation_reason: cancelReason || undefined,
        },
        {
          onSuccess: () => {
            setCancelDialog(null);
            setCancelReason("");
          },
        }
      );
    } else {
      updateVisitStatus.mutate(
        {
          id: cancelDialog.id,
          status: "cancelled",
          owner_note: cancelReason || undefined,
        },
        {
          onSuccess: () => {
            setCancelDialog(null);
            setCancelReason("");
          },
        }
      );
    }
  };

  const handleReschedule = () => {
    if (!rescheduleDialog || !rescheduleDate) return;
    updateVisitStatus.mutate(
      {
        id: rescheduleDialog,
        status: "rescheduled",
        rescheduled_date: rescheduleDate,
        owner_note: rescheduleNote || undefined,
      },
      {
        onSuccess: () => {
          setRescheduleDialog(null);
          setRescheduleDate("");
          setRescheduleNote("");
        },
      }
    );
  };

  const filteredBookings =
    statusFilter === "all"
      ? bookings
      : bookings?.filter((b) => b.status === statusFilter);

  const filteredVisits =
    statusFilter === "all"
      ? visits
      : visits?.filter((v) => v.status === statusFilter);

  const bookingCounts = {
    all: bookings?.length ?? 0,
    pending: bookings?.filter((b) => b.status === "pending").length ?? 0,
    confirmed: bookings?.filter((b) => b.status === "confirmed").length ?? 0,
    completed: bookings?.filter((b) => b.status === "completed").length ?? 0,
    cancelled: bookings?.filter((b) => b.status === "cancelled").length ?? 0,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Bookings & Visits</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isOwnerOrAdmin
              ? "Manage booking and visit requests for your properties"
              : "Track your booking and visit history"}
          </p>
        </div>
      </div>

      {/* Stats summary */}
      {tab === "bookings" && bookings && bookings.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              { key: "all", label: "Total Bookings", iconColor: "text-blue-500", iconBg: "bg-blue-500/10", sub: `${bookingCounts.confirmed} confirmed · ${bookingCounts.completed} completed` },
              { key: "pending", label: "Pending", iconColor: "text-amber-500", iconBg: "bg-amber-500/10", sub: "Awaiting confirmation" },
              { key: "confirmed", label: "Confirmed", iconColor: "text-emerald-500", iconBg: "bg-emerald-500/10", sub: "Active bookings" },
              { key: "completed", label: "Completed", iconColor: "text-blue-500", iconBg: "bg-blue-500/10", sub: `${bookingCounts.cancelled} cancelled` },
            ] as const
          ).map((stat) => {
            const Icon = stat.key === "all" ? CalendarCheck : STATUS_ICONS[stat.key];
            const count = bookingCounts[stat.key];
            return (
              <Card
                key={stat.key}
                className="border-border/40 cursor-pointer transition-all hover:shadow-md"
                onClick={() => setStatusFilter(stat.key === "all" ? "all" : stat.key)}
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        {stat.label}
                      </p>
                      <p className="text-2xl font-bold mt-1">{count}</p>
                    </div>
                    <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", stat.iconBg)}>
                      <Icon className={cn("h-5 w-5", stat.iconColor)} />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-3">
                    {stat.sub}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Tabs + Filter */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          <button
            onClick={() => {
              setTab("bookings");
              setStatusFilter("all");
            }}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              tab === "bookings"
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <CalendarCheck className="inline-block h-3.5 w-3.5 mr-1.5 -mt-0.5" />
            Bookings
            {bookings?.length ? (
              <span className="ml-1.5 text-xs text-muted-foreground">
                {bookings.length}
              </span>
            ) : null}
          </button>
          <button
            onClick={() => {
              setTab("visits");
              setStatusFilter("all");
            }}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              tab === "visits"
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Eye className="inline-block h-3.5 w-3.5 mr-1.5 -mt-0.5" />
            Visits
            {visits?.length ? (
              <span className="ml-1.5 text-xs text-muted-foreground">
                {visits.length}
              </span>
            ) : null}
          </button>
        </div>

        <Select
          value={statusFilter}
          onValueChange={(v) => v && setStatusFilter(v)}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {tab === "bookings" ? (
              <>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </>
            ) : (
              <>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="rescheduled">Rescheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </>
            )}
          </SelectContent>
        </Select>
      </div>

      {/* Bookings Tab */}
      {tab === "bookings" &&
        (bLoading ? (
          <BookingListSkeleton count={4} />
        ) : !filteredBookings?.length ? (
          <EmptyState
            icon={CalendarCheck}
            title="No bookings found"
            description={
              statusFilter !== "all"
                ? `No ${statusFilter} bookings at the moment.`
                : user?.role === "renter"
                  ? "Browse properties and book your next home."
                  : "Booking requests will appear here."
            }
            action={
              statusFilter !== "all"
                ? { label: "View All Bookings", href: "#", onClick: () => setStatusFilter("all") }
                : user?.role === "renter"
                  ? { label: "Browse Properties", href: "/properties" }
                  : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => {
              const days = getDaysDiff(booking.start_date, booking.end_date);
              const StatusIcon = STATUS_ICONS[booking.status];
              return (
                <Card
                  key={booking.id}
                  className="border-border/40 overflow-hidden hover:shadow-md transition-shadow"
                >
                  <CardContent className="p-0">
                    <div className="flex">
                      {/* Status accent */}
                      <div
                        className={cn(
                          "w-1.5 shrink-0",
                          booking.status === "pending" && "bg-amber-400",
                          booking.status === "confirmed" && "bg-emerald-500",
                          booking.status === "completed" && "bg-blue-500",
                          booking.status === "cancelled" && "bg-red-400"
                        )}
                      />

                      <div className="flex-1 p-5 space-y-4">
                        {/* Header row */}
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <Link
                                href={`/properties/${booking.property_id}`}
                                className="text-base font-semibold hover:text-primary transition-colors truncate"
                              >
                                {booking.property_title}
                              </Link>
                              <Badge
                                className={cn(
                
                                  BOOKING_STATUS_COLORS[booking.status] ?? ""
                                )}
                                variant="outline"
                              >
                                <StatusIcon className="h-3 w-3 mr-1" />
                                {booking.status}
                              </Badge>
                            </div>
                            {booking.property_address && (
                              <p className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
                                <MapPin className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  {booking.property_address}
                                </span>
                              </p>
                            )}
                          </div>

                          <div className="text-right shrink-0 space-y-0.5">
                            <p className="text-lg font-bold text-primary">
                              {formatCurrency(booking.total_price)}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {days} {days === 1 ? "day" : "days"} &middot;{" "}
                              {formatCurrency(Math.round(booking.total_price / days))}/day
                            </p>
                          </div>
                        </div>

                        {/* Details grid */}
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="font-medium">{formatDate(booking.start_date)}</span>
                            <ArrowRight className="h-3 w-3 text-muted-foreground/50" />
                            <span className="font-medium">{formatDateFull(booking.end_date)}</span>
                          </div>
                          {isOwnerOrAdmin && booking.user_name && (
                            <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs">
                              <User className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>{booking.user_name}</span>
                            </div>
                          )}
                          {isOwnerOrAdmin && booking.user_phone && (
                            <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs">
                              <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>{booking.user_phone}</span>
                            </div>
                          )}
                        </div>

                        {/* Notes */}
                        {booking.note && (
                          <div className="flex items-start gap-2.5 rounded-lg bg-muted/40 border border-border/30 p-3 text-xs text-muted-foreground">
                            <MessageSquare className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground/70" />
                            <span>{booking.note}</span>
                          </div>
                        )}
                        {booking.cancellation_reason && (
                          <div className="flex items-start gap-2.5 rounded-lg bg-red-50 dark:bg-red-500/5 border border-red-200/50 dark:border-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                            <XCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                            <div>
                              <span className="font-medium">Cancellation reason: </span>
                              {booking.cancellation_reason}
                            </div>
                          </div>
                        )}

                        {/* Timeline + Actions */}
                        <div className="flex items-end justify-between gap-4 pt-2 border-t border-border/30">
                          <StatusTimeline booking={booking} />

                          <div className="flex gap-2 shrink-0">
                            {booking.status === "pending" &&
                              isOwnerOrAdmin && (
                                <>
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      updateBookingStatus.mutate({
                                        id: booking.id,
                                        status: "confirmed",
                                      })
                                    }
                                    disabled={updateBookingStatus.isPending}
                                  >
                                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                    Confirm
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-destructive hover:bg-destructive/5"
                                    onClick={() =>
                                      setCancelDialog({
                                        id: booking.id,
                                        type: "booking",
                                      })
                                    }
                                  >
                                    Decline
                                  </Button>
                                </>
                              )}

                            {booking.status === "confirmed" &&
                              isOwnerOrAdmin && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    updateBookingStatus.mutate({
                                      id: booking.id,
                                      status: "completed",
                                    })
                                  }
                                  disabled={updateBookingStatus.isPending}
                                >
                                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                  Mark Complete
                                </Button>
                              )}

                            {booking.status === "confirmed" &&
                              user?.role === "renter" && (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    setPayDialog({
                                      bookingId: booking.id,
                                      amount: booking.total_price,
                                    })
                                  }
                                >
                                  <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                                  Pay Now
                                </Button>
                              )}

                            {booking.status === "pending" &&
                              user?.role === "renter" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-destructive hover:bg-destructive/5"
                                  onClick={() =>
                                    setCancelDialog({
                                      id: booking.id,
                                      type: "booking",
                                    })
                                  }
                                >
                                  Cancel
                                </Button>
                              )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ))}

      {/* Visits Tab */}
      {tab === "visits" &&
        (vLoading ? (
          <BookingListSkeleton count={4} />
        ) : !filteredVisits?.length ? (
          <EmptyState
            icon={Eye}
            title="No visits found"
            description={
              user?.role === "renter"
                ? "Request a visit from the property detail page."
                : "Visit requests will appear here."
            }
            action={
              user?.role === "renter"
                ? { label: "Browse Properties", href: "/properties" }
                : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredVisits.map((visit) => {
              const VisitStatusIcon =
                visit.status === "pending" ? Clock :
                visit.status === "accepted" ? CheckCircle2 :
                visit.status === "rescheduled" ? Clock :
                visit.status === "completed" ? CalendarCheck : XCircle;

              return (
                <Card
                  key={visit.id}
                  className="border-border/40 overflow-hidden hover:shadow-md transition-shadow"
                >
                  <CardContent className="p-0">
                    <div className="flex">
                      {/* Status accent */}
                      <div
                        className={cn(
                          "w-1.5 shrink-0",
                          visit.status === "pending" && "bg-amber-400",
                          visit.status === "accepted" && "bg-emerald-500",
                          visit.status === "rescheduled" && "bg-orange-400",
                          visit.status === "completed" && "bg-blue-500",
                          visit.status === "cancelled" && "bg-red-400"
                        )}
                      />

                      <div className="flex-1 p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 flex-1 space-y-3">
                            <div>
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <Link
                                  href={`/properties/${visit.property_id}`}
                                  className="text-base font-semibold hover:text-primary transition-colors truncate"
                                >
                                  {visit.property_title}
                                </Link>
                                <Badge
                                  className={cn(
                  
                                    VISIT_STATUS_COLORS[visit.status] ?? ""
                                  )}
                                  variant="outline"
                                >
                                  <VisitStatusIcon className="h-3 w-3 mr-1" />
                                  {visit.status}
                                </Badge>
                              </div>
                              {visit.property_address && (
                                <p className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
                                  <MapPin className="h-3 w-3 shrink-0" />
                                  <span className="truncate">
                                    {visit.property_address}
                                  </span>
                                </p>
                              )}
                            </div>

                            {/* Visit info chips */}
                            <div className="flex flex-wrap items-center gap-3">
                              <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs">
                                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="font-medium">
                                  {new Date(visit.proposed_date).toLocaleDateString(
                                    "en-GB",
                                    {
                                      weekday: "short",
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    }
                                  )}
                                </span>
                                <span className="text-muted-foreground">
                                  {new Date(visit.proposed_date).toLocaleTimeString(
                                    "en-GB",
                                    { hour: "2-digit", minute: "2-digit" }
                                  )}
                                </span>
                              </div>
                              {isOwnerOrAdmin && (
                                <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs">
                                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                                  <span>{visit.user_name}</span>
                                  {visit.user_phone && (
                                    <span className="text-muted-foreground">({visit.user_phone})</span>
                                  )}
                                </div>
                              )}
                            </div>

                            {visit.rescheduled_date && (
                              <div className="flex items-center gap-2 rounded-lg bg-orange-50 dark:bg-orange-500/5 border border-orange-200/50 dark:border-orange-500/10 px-3 py-2 text-xs text-orange-600 dark:text-orange-400">
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                  <span className="font-medium">Rescheduled to: </span>
                                  {new Date(visit.rescheduled_date).toLocaleDateString("en-GB", {
                                    weekday: "short",
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                            )}

                            {visit.note && (
                              <div className="flex items-start gap-2.5 rounded-lg bg-muted/40 border border-border/30 p-3 text-xs text-muted-foreground">
                                <MessageSquare className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground/70" />
                                <span>{visit.note}</span>
                              </div>
                            )}
                            {visit.owner_note && (
                              <div className="flex items-start gap-2.5 rounded-lg bg-primary/5 border border-primary/10 p-3 text-xs text-muted-foreground">
                                <Building2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary/70" />
                                <span>
                                  <span className="font-medium text-foreground">Owner: </span>
                                  {visit.owner_note}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="flex flex-col gap-2 shrink-0">
                            {visit.status === "pending" && isOwnerOrAdmin && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    updateVisitStatus.mutate({
                                      id: visit.id,
                                      status: "accepted",
                                    })
                                  }
                                  disabled={updateVisitStatus.isPending}
                                >
                                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                  Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setRescheduleDialog(visit.id)
                                  }
                                >
                                  <Clock className="mr-1.5 h-3.5 w-3.5" />
                                  Reschedule
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-destructive hover:bg-destructive/5"
                                  onClick={() =>
                                    setCancelDialog({
                                      id: visit.id,
                                      type: "visit",
                                    })
                                  }
                                >
                                  Decline
                                </Button>
                              </>
                            )}

                            {visit.status === "accepted" && isOwnerOrAdmin && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateVisitStatus.mutate({
                                    id: visit.id,
                                    status: "completed",
                                  })
                                }
                                disabled={updateVisitStatus.isPending}
                              >
                                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                Completed
                              </Button>
                            )}

                            {(visit.status === "pending" ||
                              visit.status === "accepted") &&
                              user?.role === "renter" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-destructive hover:bg-destructive/5"
                                  onClick={() =>
                                    setCancelDialog({
                                      id: visit.id,
                                      type: "visit",
                                    })
                                  }
                                >
                                  Cancel
                                </Button>
                              )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ))}

      {/* Cancel Dialog */}
      <Dialog
        open={!!cancelDialog}
        onOpenChange={(open) => {
          if (!open) {
            setCancelDialog(null);
            setCancelReason("");
          }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Cancel {cancelDialog?.type === "visit" ? "Visit" : "Booking"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Reason (optional)</Label>
              <Textarea
                placeholder="Why are you cancelling?"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setCancelDialog(null);
                  setCancelReason("");
                }}
              >
                Keep
              </Button>
              <Button
                variant="destructive"
                onClick={handleCancel}
                disabled={
                  updateBookingStatus.isPending || updateVisitStatus.isPending
                }
              >
                {(updateBookingStatus.isPending ||
                  updateVisitStatus.isPending) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Confirm Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog
        open={!!rescheduleDialog}
        onOpenChange={(open) => {
          if (!open) {
            setRescheduleDialog(null);
            setRescheduleDate("");
            setRescheduleNote("");
          }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reschedule Visit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>New Date & Time</Label>
              <Input
                type="datetime-local"
                value={rescheduleDate}
                min={new Date().toISOString().slice(0, 16)}
                onChange={(e) => setRescheduleDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Note (optional)</Label>
              <Textarea
                placeholder="Let the visitor know why..."
                value={rescheduleNote}
                onChange={(e) => setRescheduleNote(e.target.value)}
                rows={2}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setRescheduleDialog(null);
                  setRescheduleDate("");
                  setRescheduleNote("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleReschedule}
                disabled={!rescheduleDate || updateVisitStatus.isPending}
              >
                {updateVisitStatus.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Reschedule
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog
        open={!!payDialog}
        onOpenChange={(open) => {
          if (!open) {
            setPayDialog(null);
            setPayMethod("bkash");
            setPayTxnId("");
          }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Make Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl bg-primary/5 border border-primary/10 p-5 text-center">
              <p className="text-xs text-muted-foreground">Amount Due</p>
              <p className="text-3xl font-bold text-primary mt-1">
                {formatCurrency(payDialog?.amount ?? 0)}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Payment Method</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["bkash", "nagad", "rocket", "cash"] as PaymentMethod[]).map(
                  (m) => (
                    <button
                      key={m}
                      onClick={() => setPayMethod(m)}
                      className={cn(
                        "rounded-lg p-2.5 text-sm font-medium transition-all",
                        payMethod === m
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {PAYMENT_METHOD_LABELS[m]}
                    </button>
                  )
                )}
              </div>
            </div>

            {payMethod !== "cash" && (
              <div className="space-y-2">
                <Label>Transaction ID</Label>
                <Input
                  placeholder={`Enter your ${PAYMENT_METHOD_LABELS[payMethod]} transaction ID`}
                  value={payTxnId}
                  onChange={(e) => setPayTxnId(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Send {formatCurrency(payDialog?.amount ?? 0)} to the
                  owner&apos;s {PAYMENT_METHOD_LABELS[payMethod]} number, then
                  enter the transaction ID above.
                </p>
              </div>
            )}

            {payMethod === "cash" && (
              <p className="text-xs text-muted-foreground">
                Cash payment will remain pending until the owner confirms
                receipt.
              </p>
            )}

            <Button
              className="w-full"
              onClick={() => {
                if (!payDialog) return;
                createPayment.mutate(
                  {
                    booking_id: payDialog.bookingId,
                    method: payMethod,
                    transaction_id: payTxnId || undefined,
                  },
                  {
                    onSuccess: () => {
                      setPayDialog(null);
                      setPayMethod("bkash");
                      setPayTxnId("");
                    },
                  }
                );
              }}
              disabled={
                createPayment.isPending ||
                (payMethod !== "cash" && !payTxnId.trim())
              }
            >
              {createPayment.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {payMethod === "cash" ? "Submit Cash Payment" : "Confirm Payment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
