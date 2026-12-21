'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import './globals.css';
import { Sidebar } from '@/components/sidebar';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { ProtectedRoute } from '@/components/protected-route';
import { useStoreInit } from '@/hooks/use-store-init';
import { cn } from '@/lib/utils';
import { ToastProvider } from '@/components/ui/toast';

const AUTH_PATHS = ['/login', '/primeiro-acesso', '/signup', '/acesso-negado'];

export function LayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  useStoreInit();
  const pathname = usePathname();
  const isAuthPage = AUTH_PATHS.some((p) => pathname.startsWith(p));
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (isAuthPage) {
    return (
      <ToastProvider>
        <div className="min-h-screen bg-background text-foreground antialiased">
          {children}
        </div>
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <div className="min-h-screen bg-background text-foreground antialiased">
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(!collapsed)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div
          className={cn(
            'flex flex-col min-h-screen transition-all duration-300 ease-in-out',
            collapsed ? 'md:pl-20' : 'md:pl-[280px]'
          )}
        >
          <div className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-2 h-14 px-2 bg-card/95 backdrop-blur border-b border-border pt-[env(safe-area-inset-top)]">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="flex items-center justify-center w-11 h-11 rounded-lg text-muted-foreground active:bg-muted active:text-foreground transition-colors"
                aria-label="Abrir menu"
              >
                <Menu size={20} />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex items-center justify-center w-7 h-7 rounded-md bg-primary text-white font-extrabold text-[11px] shrink-0 font-display">
                  K
                </div>
                <span className="text-[13px] font-bold text-foreground truncate font-display">
                  Kima <span className="text-primary">Financeiro</span>
                </span>
              </div>
            </div>
            <ProfileDropdown />
          </div>
          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <ProtectedRoute>{children}</ProtectedRoute>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
