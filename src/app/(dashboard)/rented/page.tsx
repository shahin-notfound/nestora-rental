'use client';

import Link from 'next/link';
import { KeyRound, MapPin, Bed, Bath, Calendar, User, Phone } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useRentals } from '@/hooks/use-rentals';
import { useAuthStore } from '@/stores/auth.store';
import { PropertyGridSkeleton } from '@/components/shared/skeleton-loader';
import { EmptyState } from '@/components/shared/empty-state';
import { cn, formatCurrency } from '@/lib/utils';
import { PROPERTY_TYPE_LABELS, RENTAL_STATUS_COLORS } from '@/lib/constants';
import type { Rental } from '@/types';

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function RentedPage() {
  const { data: rentals, isLoading } = useRentals();
  const { user } = useAuthStore();

  const isOwnerOrAdmin = user?.role === 'owner' || user?.role === 'admin';

  const heading = isOwnerOrAdmin ? 'Rented Out' : 'My Rentals';
  const subheading = isOwnerOrAdmin
    ? 'Properties currently rented out and who is renting them'
    : 'Properties you are currently renting';

  // Owners care who the tenant is; renters care who the landlord is.
  const counterparty = (rental: Rental) =>
    isOwnerOrAdmin
      ? { label: 'Tenant', name: rental.renter_name, phone: rental.renter_phone }
      : { label: 'Owner', name: rental.owner_name, phone: rental.owner_phone };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">{heading}</h1>
        <p className="text-muted-foreground">
          {subheading}
          {rentals ? ` (${rentals.length})` : ''}
        </p>
      </div>

      {isLoading ? (
        <PropertyGridSkeleton count={4} />
      ) : !rentals?.length ? (
        <EmptyState
          icon={KeyRound}
          title={isOwnerOrAdmin ? 'Nothing rented out yet' : 'No active rentals'}
          description={
            isOwnerOrAdmin
              ? 'Once you confirm a booking, that property moves here and stops showing on the Properties page.'
              : 'Once an owner confirms your booking, the property appears here.'
          }
          action={{ label: 'Go to Bookings', href: '/bookings' }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rentals.map((rental) => {
            const other = counterparty(rental);
            return (
              <Card
                key={rental.id}
                className="overflow-hidden border-border/40 transition-all hover:border-border hover:shadow-sm h-full"
              >
                <Link href={`/properties/${rental.property_id}`}>
                  <div className="h-[160px] bg-muted relative">
                    {rental.property_image ? (
                      <img
                        src={rental.property_image}
                        alt={rental.property_title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        No image
                      </div>
                    )}
                    <Badge className="absolute top-2 right-2">
                      {PROPERTY_TYPE_LABELS[rental.property_type] ?? rental.property_type}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        'absolute top-2 left-2',
                        RENTAL_STATUS_COLORS[rental.status] ?? '',
                      )}
                    >
                      {rental.status === 'completed' ? 'Rent completed' : 'Active'}
                    </Badge>
                  </div>
                </Link>

                <CardContent className="p-4">
                  <Link href={`/properties/${rental.property_id}`}>
                    <h3 className="font-semibold truncate">{rental.property_title}</h3>
                  </Link>
                  <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{rental.property_address}</span>
                  </div>

                  <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {formatDate(rental.start_date)} &rarr; {formatDate(rental.end_date)}
                    </span>
                  </div>

                  <div className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
                    <p className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5 shrink-0" />
                      <span className="shrink-0">{other.label}:</span>
                      <span className="truncate text-foreground">{other.name}</span>
                    </p>
                    {other.phone && (
                      <p className="flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{other.phone}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div>
                      <p className="text-lg font-bold text-primary">
                        {formatCurrency(rental.total_price)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {rental.months} {rental.months === 1 ? 'month' : 'months'} &middot;{' '}
                        {formatCurrency(rental.price_per_month)}/month
                      </p>
                    </div>
                    <div className="flex gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Bed className="h-3.5 w-3.5" /> {rental.bedrooms}
                      </span>
                      <span className="flex items-center gap-1">
                        <Bath className="h-3.5 w-3.5" /> {rental.bathrooms}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
