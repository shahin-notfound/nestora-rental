'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Building2, CalendarCheck, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const items = [
  { path: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { path: '/properties', label: 'Properties', icon: Building2 },
  { path: '/bookings', label: 'Bookings', icon: CalendarCheck },
  { path: '/profile', label: 'Profile', icon: User },
];

export function MobileDock() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-border/40 bg-background/80 py-1.5 backdrop-blur-xl lg:hidden">
      {items.map((item) => {
        const isActive = item.path === '/dashboard' ? pathname === item.path : pathname.startsWith(item.path);
        return (
          <Link
            key={item.path}
            href={item.path}
            className={cn(
              'flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-medium transition-colors',
              isActive ? 'text-primary' : 'text-muted-foreground/70'
            )}
          >
            <item.icon className={cn("h-4.5 w-4.5", isActive && "stroke-[2.5]")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
