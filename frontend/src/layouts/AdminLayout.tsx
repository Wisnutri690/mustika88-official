import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Car,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Settings,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface AdminNavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  showUnreadBadge?: boolean;
}

const adminNavItems: AdminNavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/vehicles', label: 'Daftar Unit', icon: Car },
  { to: '/admin/media', label: 'Foto & Video', icon: ImageIcon },
  { to: '/admin/sales', label: 'Penjualan', icon: TrendingUp },
  {
    to: '/admin/notifications',
    label: 'Lead Masuk',
    icon: Bell,
    showUnreadBadge: true,
  },
  { to: '/admin/marketing', label: 'Tim Marketing', icon: Users },
  { to: '/admin/settings', label: 'Pengaturan', icon: Settings },
];

function resolveSectionTitle(pathname: string): string {
  if (pathname === '/admin/vehicles/new') {
    return 'Tambah Unit';
  }
  if (/^\/admin\/vehicles\/[^/]+\/edit$/.test(pathname)) {
    return 'Edit Unit';
  }
  const matched = adminNavItems.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  );
  return matched?.label ?? 'Admin Workspace';
}

export function AdminLayout() {
  const { admin, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sectionTitle = resolveSectionTitle(location.pathname);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setDrawerOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const renderSidebarContent = (isMobileDrawer: boolean) => (
    <>
      <div className="flex h-1 w-full shrink-0">
        <div className="w-3/4 bg-[#1E3A8A]" />
        <div className="w-1/4 bg-[#EA580C]" />
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[#1E3A8A] font-display text-base font-extrabold tracking-wider text-white">
            M88
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-lg font-bold uppercase tracking-wide text-white">
              Mustika 88
            </div>
            <div className="text-[11px] font-medium text-slate-400">
              Admin Showroom
            </div>
          </div>
        </div>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup menu navigasi"
            className="inline-flex items-center justify-center rounded-sm border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {adminNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => {
                if (isMobileDrawer) {
                  setDrawerOpen(false);
                }
              }}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-sm border-l-4 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-l-[#EA580C] bg-[#1E3A8A] text-white'
                    : 'border-l-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>

              {item.showUnreadBadge && unreadCount > 0 && (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-sm bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-1.5 border-t border-slate-800 p-4">
        <Link
          to="/"
          onClick={() => {
            if (isMobileDrawer) {
              setDrawerOpen(false);
            }
          }}
          className="flex items-center gap-2 rounded-sm px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Website Utama</span>
        </Link>

        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-xs font-medium text-rose-300 transition-colors hover:bg-rose-950/60 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loggingOut ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4 shrink-0" />
          )}
          <span>{loggingOut ? 'Sedang Keluar...' : 'Keluar'}</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] font-sans text-[#0F172A]">
      <div className="flex min-h-screen w-full">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-[240px] lg:flex-col lg:border-r lg:border-slate-800 lg:bg-[#0F172A] lg:text-slate-100">
          {renderSidebarContent(false)}
        </aside>

        {/* Mobile / Tablet Slide-Over Drawer & Backdrop */}
        <div
          aria-hidden={!drawerOpen}
          onClick={() => setDrawerOpen(false)}
          className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 lg:hidden ${
            drawerOpen
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
          }`}
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi Admin"
          aria-hidden={!drawerOpen}
          className={`fixed inset-y-0 left-0 z-50 flex w-[260px] max-w-[82vw] flex-col border-r border-slate-800 bg-[#0F172A] text-slate-100 shadow-2xl transition-transform duration-200 ease-out lg:hidden ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderSidebarContent(true)}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col lg:ml-[240px]">
          <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Buka menu navigasi"
                aria-expanded={drawerOpen}
                className="inline-flex shrink-0 items-center justify-center rounded-sm border border-slate-300 bg-white p-2 text-[#0F172A] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <h2 className="truncate font-display text-lg font-bold uppercase tracking-tight text-[#0F172A] sm:text-xl">
                {sectionTitle}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
              <Link
                to="/admin/notifications"
                className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] sm:gap-2 sm:px-3"
              >
                <Bell className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
                <span className="hidden sm:inline">Lead Masuk</span>
                {unreadCount > 0 && (
                  <span className="rounded-sm bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>

              {admin && (
                <div className="hidden border-l border-[#E2E8F0] pl-3 text-right leading-tight sm:block sm:pl-4">
                  <div className="max-w-[140px] truncate text-xs font-bold text-[#0F172A]">
                    {admin.name}
                  </div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                    {admin.role}
                  </div>
                </div>
              )}
            </div>
          </header>

          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto min-w-0 max-w-[1280px]">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
