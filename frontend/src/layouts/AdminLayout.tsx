import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Car,
  CarFront,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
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
  { to: '/admin/vehicles', label: 'Vehicles', icon: Car },
  { to: '/admin/media', label: 'Vehicle Media', icon: ImageIcon },
  { to: '/admin/sales', label: 'Sales Monitoring', icon: TrendingUp },
  {
    to: '/admin/notifications',
    label: 'Notification Log',
    icon: Bell,
    showUnreadBadge: true,
  },
  { to: '/admin/marketing', label: 'Marketing Team', icon: Users },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings },
];

function resolveSectionTitle(pathname: string): string {
  const matched = adminNavItems.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );
  return matched?.label ?? 'Admin Workspace';
}

/**
 * Admin Workspace Layout (PRD Section 5.2):
 * Strict Desktop-Only Design: minimum width 1240px, fixed left sidebar 250px,
 * horizontal scroll apabila viewport di bawah 1240px.
 */
export function AdminLayout() {
  const { admin, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

  const sectionTitle = resolveSectionTitle(location.pathname);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-auto bg-slate-100">
      <div className="flex min-h-screen min-w-[1240px]">
        <aside className="fixed inset-y-0 left-0 z-20 flex w-[250px] flex-col border-r border-slate-800 bg-slate-900 text-slate-100">
          <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-accent text-white">
              <CarFront className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-base font-bold tracking-tight text-white">
                Mustika 88
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                Admin Workspace
              </div>
            </div>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-brand-accent text-white shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>

                  {item.showUnreadBadge && unreadCount > 0 && (
                    <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="border-t border-slate-800 p-4">
            {admin && (
              <div className="mb-3 rounded-lg border border-slate-800 bg-slate-800/60 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-white">
                    {admin.name}
                  </span>
                  <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                    {admin.role}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-slate-400">
                  {admin.email}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Link
                to="/"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Official Website</span>
              </Link>

              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-300 transition-colors hover:bg-rose-950/60 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loggingOut ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4 shrink-0" />
                )}
                <span>{loggingOut ? 'Sedang Keluar...' : 'Keluar (Logout)'}</span>
              </button>
            </div>
          </div>
        </aside>

        <div className="ml-[250px] flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-8">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-bold text-slate-900">{sectionTitle}</h2>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                Desktop Workspace (Min 1240px)
              </span>
            </div>

            <div className="flex items-center gap-4">
              <Link
                to="/admin/notifications"
                className="relative inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Bell className="h-4 w-4 text-slate-600" />
                <span>Notifikasi Lead</span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount} baru
                  </span>
                )}
              </Link>

              {admin && (
                <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-amber-400">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-xs font-semibold text-slate-900">
                      {admin.name}
                    </div>
                    <div className="text-[11px] text-slate-500">{admin.email}</div>
                  </div>
                </div>
              )}
            </div>
          </header>

          <main className="flex-1 p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
