'use client';

import Link from 'next/link';
import { Clock, MapPin, Trash2, Bed, Bath } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRecentlyViewedStore } from '@/stores/recently-viewed.store';
import { VerifiedBadge } from '@/components/shared/verified-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { formatCurrency } from '@/lib/utils';
import { PROPERTY_TYPE_LABELS } from '@/lib/constants';

export default function RecentlyViewedPage() {
  const items = useRecentlyViewedStore((s) => s.items);
  const clearAll = useRecentlyViewedStore((s) => s.clearAll);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Recently Viewed</h1>
          <p className="text-muted-foreground">{items.length} properties</p>
        </div>
        {items.length > 0 && (
          <Button variant="outline" size="sm" onClick={clearAll}>
            <Trash2 className="mr-1.5 h-4 w-4" />
            Clear All
          </Button>
        )}
      </div>

      {!items.length ? (
        <EmptyState
          icon={Clock}
          title="No recently viewed properties"
          description="Properties you visit will appear here for quick access."
          action={{ label: 'Browse Properties', href: '/properties' }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <Link key={item.id} href={`/properties/${item.id}`}>
              <Card className="overflow-hidden border-border/40 transition-all hover:border-border hover:shadow-sm h-full">
                <div className="h-[160px] bg-muted relative">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      No image
                    </div>
                  )}
                  <Badge className="absolute top-2 right-2">
                    {PROPERTY_TYPE_LABELS[item.type] ?? item.type}
                  </Badge>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold truncate">{item.title}</h3>
                  <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {item.location
                        ? `${item.location.area || item.location.upazila}, ${item.location.district}`
                        : item.address}
                    </span>
                  </div>
                  {item.owner_name && (
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1">
                        by <span className="text-primary">{item.owner_name}</span>
                        {item.owner_verified && <VerifiedBadge />}
                      </p>
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {item.is_furnished && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Furnished</span>
                    )}
                    {item.has_parking && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Parking</span>
                    )}
                    {item.has_lift && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Lift</span>
                    )}
                    {item.has_generator && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Generator</span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-lg font-bold text-primary">
                      {formatCurrency(item.price)}
                      <span className="text-xs font-normal text-muted-foreground">/month</span>
                    </p>
                    <div className="flex gap-3 text-xs text-muted-foreground">
                      {item.bedrooms != null && (
                        <span className="flex items-center gap-1">
                          <Bed className="h-3.5 w-3.5" /> {item.bedrooms}
                        </span>
                      )}
                      {item.bathrooms != null && (
                        <span className="flex items-center gap-1">
                          <Bath className="h-3.5 w-3.5" /> {item.bathrooms}
                        </span>
                      )}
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
