'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { MobileDock } from '@/components/layout/mobile-dock';
import { useAuthStore } from '@/stores/auth.store';
import { useUser } from '@/hooks/use-auth';
import { PageLoader } from '@/components/shared/loading-spinner';
import { ErrorBoundary } from '@/components/shared/error-boundary';
import { ChatPopover } from '@/components/chat/chat-popover';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { token, _hasHydrated } = useAuthStore();
  const { isLoading } = useUser();

  useEffect(() => {
    if (_hasHydrated && !token) {
      router.push('/login');
    }
  }, [token, _hasHydrated, router]);

  if (!_hasHydrated) return <PageLoader />;
  if (!token) return null;
  if (isLoading) return <PageLoader />;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar className="hidden w-60 lg:flex" />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 pb-20 lg:p-6 lg:pb-6">
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
        <MobileDock />
      </div>
      <ChatPopover />
    </div>
  );
}
