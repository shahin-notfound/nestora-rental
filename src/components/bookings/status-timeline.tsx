"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types";

interface StatusTimelineProps {
  booking: Booking;
}

interface Step {
  label: string;
  description?: string;
  status: "completed" | "current" | "upcoming" | "cancelled";
}

function getSteps(booking: Booking): Step[] {
  const steps: Step[] = [];

  steps.push({
    label: "Requested",
    description: booking.created_at
      ? new Date(booking.created_at).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
        })
      : "Booking placed",
    status: "completed",
  });

  if (booking.status === "cancelled") {
    steps.push({
      label: "Cancelled",
      description: booking.cancelled_at
        ? new Date(booking.cancelled_at).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
          })
        : "Booking cancelled",
      status: "cancelled",
    });
    return steps;
  }

  if (booking.confirmed_at) {
    steps.push({
      label: "Confirmed",
      description: new Date(booking.confirmed_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      }),
      status: "completed",
    });
  } else if (booking.status === "pending") {
    steps.push({
      label: "Confirmed",
      description: "Awaiting owner",
      status: "current",
    });
  }

  if (booking.completed_at) {
    steps.push({
      label: "Completed",
      description: new Date(booking.completed_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      }),
      status: "completed",
    });
  } else if (booking.status === "confirmed") {
    steps.push({
      label: "Completed",
      description: "In progress",
      status: "current",
    });
  } else if (booking.status === "pending") {
    steps.push({
      label: "Completed",
      description: "Final step",
      status: "upcoming",
    });
  }

  return steps;
}

export function StatusTimeline({ booking }: StatusTimelineProps) {
  const steps = getSteps(booking);

  return (
    <div className="flex items-start mt-2">
      {steps.map((step, i) => (
        <div key={i} className="flex items-start">
          <div className="flex flex-col items-center">
            <div
              className={cn(
                "relative flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                step.status === "completed" && "bg-emerald-500 text-white",
                step.status === "current" &&
                  "border-2 border-primary bg-primary/10 text-primary",
                step.status === "upcoming" &&
                  "border-2 border-muted-foreground/25 bg-muted text-muted-foreground/40",
                step.status === "cancelled" && "bg-red-500 text-white",
              )}
            >
              {step.status === "completed" ? (
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              ) : step.status === "cancelled" ? (
                <X className="h-3.5 w-3.5" strokeWidth={3} />
              ) : (
                <span>{i + 1}</span>
              )}
            </div>

            <span
              className={cn(
                "mt-1.5 text-[11px] font-medium whitespace-nowrap",
                step.status === "completed" && "text-emerald-600",
                step.status === "current" && "text-primary",
                step.status === "upcoming" && "text-muted-foreground/40",
                step.status === "cancelled" && "text-red-500",
              )}
            >
              {step.label}
            </span>

            {step.description && (
              <span
                className={cn(
                  "text-[10px] whitespace-nowrap",
                  step.status === "upcoming"
                    ? "text-muted-foreground/30"
                    : "text-muted-foreground",
                )}
              >
                {step.description}
              </span>
            )}
          </div>

          {i < steps.length - 1 && (
            <div
              className={cn(
                "mt-3.5 h-[2px] w-10 sm:w-14 rounded-full",
                step.status === "completed"
                  ? "bg-emerald-500"
                  : "bg-muted-foreground/15",
                step.status === "cancelled" && "bg-red-300",
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}
