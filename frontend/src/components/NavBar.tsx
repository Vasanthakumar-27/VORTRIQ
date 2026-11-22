'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  Home,
  BookOpen,
  Code2,
  Trophy,
  BarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  Shield,
  Layers,
} from 'lucide-react';
import { useState } from 'react';
import { ThemeToggle } from './ThemeToggle';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home',        href: '/',            icon: <Home       size={16} /> },
  { label: 'Learning',    href: '/learning',    icon: <BookOpen   size={16} /> },
  { label: 'Practice',    href: '/practice',    icon: <Code2      size={16} /> },
  { label: 'Challenge',   href: '/challenge',   icon: <Trophy     size={16} /> },
  { label: 'Projects',    href: '/projects',    icon: <Layers     size={16} /> },
  { label: 'Leaderboard', href: '/leaderboard', icon: <BarChart2  size={16} /> },
  { label: 'Dashboard',   href: '/dashboard',   icon: <LayoutDashboard size={16} /> },
];

export default function NavBar() {
  const pathname = usePathname();
  const { isAuthenticated, logout, user } = useAuth();
  const [open, setOpen] = useState(false);

  if (!isAuthenticated) return null;

  return (
    <nav className="sticky top-0 z-50 bg-gray-950/90 backdrop-blur border-b border-gray-800/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">

          {/* Logo */}
          <Link
            href="/"
            className="shrink-0 hover:opacity-85 transition-opacity"
          >
            <Image
              src="/vortriq-logo.svg"
              alt="VORTRIQ"
              width={220}
              height={60}
              priority
              style={{ height: '44px', width: 'auto' }}
            />
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors ${
                    active ? 'text-orange-400' : 'text-gray-400 hover:text-orange-300'
                  }`}
                >
                  {item.icon}
                  {item.label}
                  <span className={`absolute bottom-0 left-0 h-0.5 bg-orange-500 rounded-full transition-all duration-300 ${
                    active ? 'w-full' : 'w-0 group-hover:w-full'
                  }`} />
                </Link>
              );
            })}
          </div>

          {/* Admin link + Theme toggle + Logout (desktop) */}
          <div className="hidden md:flex items-center gap-1">
            <ThemeToggle />
            {user?.is_admin && (
              <Link
                href="/admin"
                className={`group relative flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname.startsWith('/admin') ? 'text-orange-400' : 'text-red-400/80 hover:text-orange-300'
                }`}
              >
                <Shield size={16} />
                Admin
                <span className={`absolute bottom-0 left-0 h-0.5 bg-orange-500 rounded-full transition-all duration-300 ${
                  pathname.startsWith('/admin') ? 'w-full' : 'w-0 group-hover:w-full'
                }`} />
              </Link>
            )}
            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-400 hover:text-orange-300 transition-colors"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>

          {/* Hamburger (mobile) */}
          <button
            className="md:hidden p-2 text-gray-400 hover:text-white"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden border-t border-gray-800/60 bg-gray-950 px-4 pb-4 pt-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`group relative flex items-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'text-orange-400' : 'text-gray-400 hover:text-orange-300'
                }`}
              >
                {item.icon}
                {item.label}
                <span className={`absolute bottom-0 left-0 h-0.5 bg-orange-500 rounded-full transition-all duration-300 ${
                  active ? 'w-full' : 'w-0 group-hover:w-full'
                }`} />
              </Link>
            );
          })}
          <div className="flex items-center justify-between px-3 py-2.5">
            <span className="text-sm font-medium text-gray-500">Theme</span>
            <ThemeToggle />
          </div>
          {user?.is_admin && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className={`group relative flex items-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  pathname.startsWith('/admin') ? 'text-orange-400' : 'text-red-400/80 hover:text-orange-300'
                }`}
              >
                <Shield size={16} />
                Admin Panel
                <span className={`absolute bottom-0 left-0 h-0.5 bg-orange-500 rounded-full transition-all duration-300 ${
                  pathname.startsWith('/admin') ? 'w-full' : 'w-0 group-hover:w-full'
                }`} />
              </Link>
            )}
          <button
            onClick={() => { setOpen(false); logout(); }}
            className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-gray-400 hover:text-orange-300 transition-colors w-full"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}
