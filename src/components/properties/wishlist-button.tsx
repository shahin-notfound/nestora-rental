'use client';

import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWishlistCheck, useToggleWishlist } from '@/hooks/use-wishlist';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

interface WishlistButtonProps {
  propertyId: string;
  variant?: 'icon' | 'overlay';
  className?: string;
}

export function WishlistButton({ propertyId, variant = 'icon', className }: WishlistButtonProps) {
  const { user } = useAuthStore();
  const { data: wishlisted } = useWishlistCheck(propertyId, !!user);
  const toggle = useToggleWishlist();

  if (!user) return null;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle.mutate(propertyId);
  };

  if (variant === 'overlay') {
    return (
      <button
        onClick={handleClick}
        className={cn(
          'absolute top-2 left-2 z-10 rounded-full bg-white/80 p-1.5 backdrop-blur-sm transition-colors hover:bg-white',
          className
        )}
        aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      >
        <Heart className={cn('h-4 w-4', wishlisted ? 'fill-red-500 text-red-500' : 'text-gray-600')} />
      </button>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={toggle.isPending}
      className={cn(className)}
    >
      <Heart className={cn('mr-1.5 h-4 w-4', wishlisted ? 'fill-red-500 text-red-500' : '')} />
      {wishlisted ? 'Wishlisted' : 'Wishlist'}
    </Button>
  );
}
