'use client';

import Link from 'next/link';
import { Heart, MapPin, Bed, Bath } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWishlist } from '@/hooks/use-wishlist';
import { PropertyGridSkeleton } from '@/components/shared/skeleton-loader';
import { EmptyState } from '@/components/shared/empty-state';
import { VerifiedBadge } from '@/components/shared/verified-badge';
import { WishlistButton } from '@/components/properties/wishlist-button';
import { formatCurrency } from '@/lib/utils';
import { PROPERTY_TYPE_LABELS } from '@/lib/constants';

export default function WishlistPage() {
  const { data: response, isLoading } = useWishlist();

  const properties = response?.data;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Wishlist</h1>
        <p className="text-muted-foreground">
          Your saved properties{response?.meta ? ` (${response.meta.total})` : ''}
        </p>
      </div>

      {isLoading ? (
        <PropertyGridSkeleton count={8} />
      ) : !properties?.length ? (
        <EmptyState
          icon={Heart}
          title="No saved properties"
          description="Properties you wishlist will appear here. Browse properties and tap the heart icon to save."
          action={{ label: 'Browse Properties', href: '/properties' }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
                  <WishlistButton propertyId={property.id} variant="overlay" />
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold truncate">{property.title}</h3>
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
                        by <span className="text-primary">{property.owner_name}</span>
                        {property.owner_verified && <VerifiedBadge />}
                      </p>
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {property.is_furnished && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Furnished</span>
                    )}
                    {property.has_parking && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Parking</span>
                    )}
                    {property.has_lift && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Lift</span>
                    )}
                    {property.has_generator && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Generator</span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-lg font-bold text-primary">
                      {formatCurrency(property.price)}
                      <span className="text-xs font-normal text-muted-foreground">/month</span>
                    </p>
                    <div className="flex gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Bed className="h-3.5 w-3.5" /> {property.bedrooms}
                      </span>
                      <span className="flex items-center gap-1">
                        <Bath className="h-3.5 w-3.5" /> {property.bathrooms}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
