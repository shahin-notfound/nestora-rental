"use client";

import Link from "next/link";
import {
  Plus,
  Search,
  MapPin,
  Bed,
  Bath,
  Building2,
  Maximize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useProperties } from "@/hooks/use-properties";
import { useAuthStore } from "@/stores/auth.store";
import { PropertyGridSkeleton } from "@/components/shared/skeleton-loader";
import { EmptyState } from "@/components/shared/empty-state";
import { PropertyFiltersPanel } from "@/components/properties/property-filters";
import { PropertyFormDrawer } from "@/components/properties/property-form-drawer";
import { WishlistButton } from "@/components/properties/wishlist-button";
import { VerifiedBadge } from "@/components/shared/verified-badge";
import { formatCurrency } from "@/lib/utils";
import {
  PROPERTY_TYPE_LABELS,
  AMENITY_LABELS,
  PREFERENCE_LABELS,
} from "@/lib/constants";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import type { PropertyFilters } from "@/types";

export default function PropertiesPage() {
  const { user } = useAuthStore();
  const isOwnerOrAdmin = user?.role === "owner" || user?.role === "admin";
  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState<"all" | "mine">(
    isOwnerOrAdmin ? "mine" : "all",
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [filters, setFilters] = useState<PropertyFilters>({
    page: 1,
    limit: 12,
    sort: "newest",
    owner_id: tab === "mine" && isOwnerOrAdmin ? user?.id : undefined,
  });

  const queryFilters = useMemo(
    () => ({
      ...filters,
      owner_id: tab === "mine" && isOwnerOrAdmin ? user?.id : undefined,
    }),
    [filters, tab, isOwnerOrAdmin, user?.id],
  );

  const { data: response, isLoading } = useProperties(queryFilters);

  const properties = response?.data;
  const meta = response?.meta;

  const handleSearchChange = (value: string) => {
    setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
  };

  const handleTabChange = (newTab: "all" | "mine") => {
    setTab(newTab);
    setFilters((f) => ({ ...f, page: 1 }));
  };

  // Collect active filter tags for display
  const activeFilterTags = useMemo(() => {
    const tags: { key: string; label: string }[] = [];
    if (filters.type)
      tags.push({
        key: "type",
        label: PROPERTY_TYPE_LABELS[filters.type] || filters.type,
      });
    if (filters.min_price || filters.max_price) {
      const min = filters.min_price
        ? `৳${filters.min_price.toLocaleString()}`
        : "৳0";
      const max = filters.max_price
        ? `৳${filters.max_price.toLocaleString()}`
        : "৳∞";
      tags.push({ key: "price", label: `${min} - ${max}` });
    }
    if (filters.bedrooms)
      tags.push({ key: "bedrooms", label: `${filters.bedrooms}+ Beds` });
    if (filters.bathrooms)
      tags.push({ key: "bathrooms", label: `${filters.bathrooms}+ Baths` });
    for (const [key, label] of Object.entries({
      ...PREFERENCE_LABELS,
      ...AMENITY_LABELS,
    })) {
      if (filters[key as keyof PropertyFilters] === "true") {
        tags.push({ key, label });
      }
    }
    return tags;
  }, [filters]);

  const removeFilter = (key: string) => {
    if (key === "price") {
      setFilters((f) => ({
        ...f,
        min_price: undefined,
        max_price: undefined,
        page: 1,
      }));
    } else if (key === "type") {
      setFilters((f) => ({ ...f, type: undefined, page: 1 }));
    } else if (key === "bedrooms") {
      setFilters((f) => ({ ...f, bedrooms: undefined, page: 1 }));
    } else if (key === "bathrooms") {
      setFilters((f) => ({ ...f, bathrooms: undefined, page: 1 }));
    } else {
      setFilters((f) => ({ ...f, [key]: undefined, page: 1 }));
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Properties</h1>
          <p className="text-muted-foreground">
            {tab === "mine"
              ? "Your listed properties"
              : "Browse available properties"}
            {meta ? ` (${meta.total} found)` : ""}
          </p>
        </div>
        {isOwnerOrAdmin && (
          <Button onClick={() => setDrawerOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Property
          </Button>
        )}
      </div>

      {/* Tabs for owners */}
      {isOwnerOrAdmin && (
        <div className="flex gap-1 rounded-lg bg-muted p-1 w-fit">
          <button
            onClick={() => handleTabChange("mine")}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              tab === "mine"
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            My Listings
          </button>
          <button
            onClick={() => handleTabChange("all")}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              tab === "all"
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            All Properties
          </button>
        </div>
      )}

      {/* Search + Sort */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by title, address, or description..."
            className="pl-9"
            value={filters.search || ""}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <Select
          value={filters.sort || "newest"}
          onValueChange={(v) =>
            v &&
            setFilters((f) => ({
              ...f,
              sort: v as PropertyFilters["sort"],
              page: 1,
            }))
          }
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest First</SelectItem>
            <SelectItem value="price_asc">Price: Low to High</SelectItem>
            <SelectItem value="price_desc">Price: High to Low</SelectItem>
            <SelectItem value="popular">Most Popular</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Active Filter Tags */}
      {activeFilterTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeFilterTags.map((tag) => (
            <button
              key={tag.key}
              onClick={() => removeFilter(tag.key)}
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
            >
              {tag.label}
              <span className="ml-0.5 text-primary/60">&times;</span>
            </button>
          ))}
        </div>
      )}

      {/* Main content with sidebar */}
      <div className="flex gap-6">
        {/* Filter sidebar */}
        <PropertyFiltersPanel filters={filters} onChange={setFilters} />

        {/* Property Grid */}
        <div className="flex-1 min-w-0">
          {isLoading ? (
            <PropertyGridSkeleton count={6} />
          ) : !properties?.length ? (
            <EmptyState
              icon={Building2}
              title={tab === "mine" ? "No listings yet" : "No properties found"}
              description={
                tab === "mine"
                  ? "You haven't listed any properties yet. Create your first listing to get started."
                  : "Try adjusting your search or filters to find properties."
              }
              action={
                tab === "mine" && isOwnerOrAdmin
                  ? {
                      label: "Add Property",
                      onClick: () => setDrawerOpen(true),
                    }
                  : undefined
              }
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {properties.map((property) => (
                  <Link key={property.id} href={`/properties/${property.id}`}>
                    <Card className="overflow-hidden border-border/40 transition-all hover:border-border hover:shadow-sm h-full">
                      <div className="h-[160px] bg-muted relative">
                        {property.images?.[0] ? (
                          <img
                            src={property.images[0].image_url}
                            alt={property.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-muted-foreground">
                            No image
                          </div>
                        )}
                        <Badge className="absolute top-2 right-2">
                          {PROPERTY_TYPE_LABELS[property.type] ?? property.type}
                        </Badge>
                        {(tab === "mine" || isAdmin) && !property.is_available ? (
                          <Badge
                            variant="destructive"
                            className="absolute top-2 left-2"
                          >
                            {property.rental_status === "completed"
                              ? "Rent completed"
                              : property.rental_status === "confirmed"
                                ? "Rented"
                                : "Unavailable"}
                          </Badge>
                        ) : (
                          <WishlistButton
                            propertyId={property.id}
                            variant="overlay"
                          />
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-semibold truncate">
                          {property.title}
                        </h3>
                        <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {property.location
                              ? `${property.location.area || property.location.upazila}, ${property.location.district}`
                              : property.address}
                          </span>
                        </div>
                        {property.owner_name && (
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            <p className="flex items-center gap-1">
                              by{" "}
                              <span className="text-primary">
                                {property.owner_name}
                              </span>
                              {property.owner_verified && <VerifiedBadge />}
                            </p>
                          </div>
                        )}
                        {/* Amenity badges */}
                        <div className="mt-2 flex flex-wrap gap-1">
                          {property.is_furnished && (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                              Furnished
                            </span>
                          )}
                          {property.has_parking && (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                              Parking
                            </span>
                          )}
                          {property.has_lift && (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                              Lift
                            </span>
                          )}
                          {property.has_generator && (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                              Generator
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <p className="text-lg font-bold text-primary">
                            {formatCurrency(property.price)}
                            <span className="text-xs font-normal text-muted-foreground">
                              /month
                            </span>
                          </p>
                          <div className="flex gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Bed className="h-3.5 w-3.5" />{" "}
                              {property.bedrooms}
                            </span>
                            <span className="flex items-center gap-1">
                              <Bath className="h-3.5 w-3.5" />{" "}
                              {property.bathrooms}
                            </span>
                            {property.area && (
                              <span className="flex items-center gap-1">
                                <Maximize2 className="h-3 w-3" />{" "}
                                {property.area}
                              </span>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {meta && meta.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={filters.page! <= 1}
                    onClick={() =>
                      setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))
                    }
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!meta.hasMore}
                    onClick={() =>
                      setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))
                    }
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <PropertyFormDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </div>
  );
}
