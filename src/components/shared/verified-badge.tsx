'use client';

import { BadgeCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VerifiedBadgeProps {
  className?: string;
  size?: 'sm' | 'md';
  label?: string;
}

export function VerifiedBadge({ className, size = 'sm', label }: VerifiedBadgeProps) {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <span className={cn('inline-flex items-center gap-0.5 text-primary', className)} title="Verified">
      <BadgeCheck className={iconSize} />
      {label && <span className="text-xs font-medium">{label}</span>}
    </span>
  );
}
