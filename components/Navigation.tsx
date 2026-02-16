'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';

export default function Navigation() {
  const pathname = usePathname();
  const { mode, username, logout } = useAuth();

  if (!mode || pathname === '/') return null;

  const isActive = (path: string) => pathname === path;

  const employeeLinks = [
    { href: '/count', label: 'Daily Count' },
  ];

  const managerLinks = [
    { href: '/alerts', label: 'Under-Par Alerts' },
    { href: '/restock', label: 'Restock Entry' },
    { href: '/weekly', label: 'Weekly Summary' },
    { href: '/ingredients', label: 'Ingredients' },
    { href: '/audit', label: 'Audit Log' },
  ];

  const links = mode === 'manager' ? managerLinks : employeeLinks;

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-8">
            <Link href={mode === 'manager' ? '/alerts' : '/count'} className="text-xl font-bold text-amber-600">
              Inventory Check
            </Link>
            <div className="hidden md:flex gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive(link.href)
                      ? 'bg-amber-50 text-amber-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600">
              {username} ({mode})
            </span>
            <button onClick={logout} className="btn btn-secondary text-sm">
              Logout
            </button>
          </div>
        </div>
        <div className="md:hidden pb-3 flex gap-2 overflow-x-auto">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap ${
                isActive(link.href)
                  ? 'bg-amber-50 text-amber-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
