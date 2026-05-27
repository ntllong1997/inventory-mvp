'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  UtensilsCrossed,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  ownerOnly?: boolean;
}

const navItems: NavItem[] = [
  { href: '/dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { href: '/inventory',  label: 'Inventory',  icon: Package },
  { href: '/count',      label: 'Count',      icon: ClipboardList },
  { href: '/recipes',    label: 'Recipes',    icon: UtensilsCrossed, ownerOnly: true },
  { href: '/reports',    label: 'Reports',    icon: BarChart3,       ownerOnly: true },
  { href: '/settings',   label: 'Settings',   icon: Settings,        ownerOnly: true },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, signOut, isOwner } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = navItems.filter((n) => !n.ownerOnly || isOwner);

  const handleSignOut = async () => {
    await signOut();
    router.replace('/');
  };

  const NavLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {visibleItems.map((item) => {
        const active =
          pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={cn('nav-link', active && 'nav-link-active')}
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
            {active && <ChevronRight className="w-3 h-3 ml-auto opacity-60" />}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 shrink-0 bg-gray-900 border-r border-gray-800 h-screen sticky top-0">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-5 border-b border-gray-800">
          <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center text-lg">
            🧋
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-100 leading-tight">Inventory</p>
            <p className="text-xs text-gray-500 leading-tight">F&B Manager</p>
          </div>
        </div>

        <NavLinks />

        {/* User footer */}
        <div className="px-3 py-3 border-t border-gray-800 space-y-1">
          <div className="px-3 py-2">
            <p className="text-xs font-medium text-gray-300 truncate">{profile?.full_name ?? profile?.email}</p>
            <p className="text-xs text-gray-600 capitalize">{profile?.role}</p>
          </div>
          <button onClick={handleSignOut} className="nav-link w-full text-left">
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile: top bar + drawer */}
      <div className="lg:hidden">
        {/* Mobile top bar */}
        <header className="flex items-center justify-between px-4 py-3 bg-gray-900 border-b border-gray-800 sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <span className="text-lg">🧋</span>
            <span className="text-sm font-semibold text-gray-100">Inventory</span>
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="btn btn-ghost btn-icon"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        {/* Drawer overlay */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          >
            <div
              className="absolute left-0 top-0 bottom-0 w-64 bg-gray-900 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-4 border-b border-gray-800">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🧋</span>
                  <span className="text-sm font-semibold text-gray-100">Inventory</span>
                </div>
                <button onClick={() => setMobileOpen(false)} className="btn btn-ghost btn-icon">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <NavLinks />

              <div className="px-3 py-3 border-t border-gray-800 space-y-1">
                <div className="px-3 py-2">
                  <p className="text-xs font-medium text-gray-300 truncate">{profile?.full_name ?? profile?.email}</p>
                  <p className="text-xs text-gray-600 capitalize">{profile?.role}</p>
                </div>
                <button onClick={handleSignOut} className="nav-link w-full text-left">
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
