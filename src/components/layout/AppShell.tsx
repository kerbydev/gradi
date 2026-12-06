import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CalendarRange,
  CheckSquare,
  Home,
  LogOut,
  Menu,
  Settings,
  TrendingUp,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { TERM_SHORT_LABELS } from '@/services/constants';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';

interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  matchPaths: string[];
  icon: React.ReactNode;
}

const PRIMARY_NAV: NavItem[] = [
  {
    label: 'Home',
    shortLabel: 'Home',
    href: '#/dashboard',
    matchPaths: ['/dashboard'],
    icon: <Home className="h-4 w-4" />,
  },
  {
    label: 'Subjects',
    shortLabel: 'Subjects',
    href: '#/subjects',
    matchPaths: ['/subjects', '/grade-calculator', '/grade-predictor'],
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    label: 'Tasks',
    shortLabel: 'Tasks',
    href: '#/assessments',
    matchPaths: ['/assessments'],
    icon: <CheckSquare className="h-4 w-4" />,
  },
  {
    label: 'GWA',
    shortLabel: 'GWA',
    href: '#/gwa',
    matchPaths: ['/gwa', '/gwa-calculator'],
    icon: <Calculator className="h-4 w-4" />,
  },
  {
    label: 'History',
    shortLabel: 'History',
    href: '#/history',
    matchPaths: ['/history', '/analytics'],
    icon: <TrendingUp className="h-4 w-4" />,
  },
];

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { path, navigate } = useRouter();
  const { snapshot, selectedSemester, selectSemester, signOutAction } =
    useAppState();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [path]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  const isNavActive = (item: NavItem) => {
    if (item.matchPaths.includes(path)) return true;
    if (item.href === '#/subjects' && path.startsWith('/subjects/')) {
      return true;
    }
    return false;
  };

  const profile = snapshot?.profile;
  const semesters = snapshot?.semesters ?? [];
  const initials = (profile?.full_name || 'S')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handleSignOut = async () => {
    await signOutAction();
    navigate('#/login');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between px-3.5 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <a
            href="#/dashboard"
            onClick={(e) => {
              e.preventDefault();
              navigate('#/dashboard');
            }}
            className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4]"
          >
            <BrandLogo size="md" />
          </a>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#1E1E24] transition-colors duration-150"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="space-y-1">
          {PRIMARY_NAV.map((item) => {
            const active = isNavActive(item);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.href);
                }}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4] ${
                  active
                    ? 'bg-[#5CD8B4]/12 text-[#5CD8B4] border border-[#5CD8B4]/25 shadow-[inset_0_1px_0_rgba(120,230,198,0.12)]'
                    : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span
                  className={active ? 'text-[#5CD8B4]' : 'text-[#71717A]'}
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-[#26262C] space-y-2">
        <a
          href="#/settings"
          onClick={(e) => {
            e.preventDefault();
            navigate('#/settings');
          }}
          aria-current={path === '/settings' ? 'page' : undefined}
          className={`flex items-center gap-3 px-2.5 py-2 rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4] ${
            path === '/settings'
              ? 'bg-[#5CD8B4]/12 border border-[#5CD8B4]/25'
              : 'hover:bg-[#1E1E24] border border-transparent'
          }`}
        >
          <div className="h-9 w-9 rounded-full bg-[#1E1E24] border border-[#26262C] flex items-center justify-center text-xs font-semibold text-[#5CD8B4] shrink-0">
            {initials || 'ST'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">
              {profile?.full_name || 'Student'}
            </p>
            <p className="text-xs text-[#71717A] truncate">
              {profile?.program || profile?.university || 'MSU-IIT'}
            </p>
          </div>
          <Settings
            className={`h-4 w-4 shrink-0 ${
              path === '/settings' ? 'text-[#5CD8B4]' : 'text-[#71717A]'
            }`}
          />
        </a>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium text-[#A1A1AA] hover:text-white hover:bg-[#1E1E24] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4]"
        >
          <LogOut className="h-4 w-4 text-[#71717A]" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-white flex">
      <aside className="hidden lg:block w-[218px] shrink-0 border-r border-white/[0.06] bg-[#08090C]/90 backdrop-blur-xl sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-10 w-[264px] max-w-[82vw] h-full bg-[#141418]/95 backdrop-blur-xl border-r border-[#26262C] shadow-2xl"
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#07080A]/75 backdrop-blur-xl">
          <div className="max-w-[1020px] mx-auto px-5 sm:px-8 min-h-[64px] py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#1E1E24] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-white truncate">
                {title}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {semesters.length > 0 && (
                <label className="sr-only" htmlFor="global-semester-switcher">
                  Select semester
                </label>
              )}
              {semesters.length > 0 && (
                <select
                  id="global-semester-switcher"
                  value={selectedSemester?.id ?? ''}
                  onChange={(e) => selectSemester(e.target.value)}
                  className="min-h-[40px] max-w-[165px] sm:max-w-[210px] rounded-full bg-[#141418] hover:bg-[#1E1E24] border border-[#26262C] px-3.5 text-xs sm:text-sm font-medium text-white transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#5CD8B4]"
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.academic_year} · {TERM_SHORT_LABELS[s.term]}
                      {s.status === 'active' ? ' (Active)' : ''}
                    </option>
                  ))}
                </select>
              )}

              <a
                href="#/semesters"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('#/semesters');
                }}
                aria-label="Manage semesters"
                title="Manage semesters"
                className={`min-h-[40px] min-w-[40px] rounded-full border inline-flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4] ${
                  path === '/semesters'
                    ? 'bg-[#5CD8B4]/12 border-[#5CD8B4]/35 text-[#5CD8B4]'
                    : 'bg-[#141418] hover:bg-[#1E1E24] border-[#26262C] text-[#A1A1AA] hover:text-white'
                }`}
              >
                <CalendarRange className="h-4 w-4 shrink-0" />
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1020px] mx-auto px-5 sm:px-8 py-6 sm:py-9 pb-28 lg:pb-12">
          {children}
        </main>

        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/[0.08] bg-[#08090C]/85 backdrop-blur-2xl px-2 py-1.5"
        >
          <div className="grid grid-cols-5 gap-1">
            {PRIMARY_NAV.map((item) => {
              const active = isNavActive(item);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.href);
                  }}
                  className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 ${
                    active
                      ? 'text-[#5CD8B4] bg-[#5CD8B4]/12'
                      : 'text-[#71717A] hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.shortLabel}</span>
                </a>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
