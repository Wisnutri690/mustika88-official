import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Car,
  CheckCircle2,
  ChevronDown,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Settings,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { ChangePasswordModal } from '../components/admin/ChangePasswordModal';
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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [passwordSuccessMessage, setPasswordSuccessMessage] = useState<string | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  const sectionTitle = resolveSectionTitle(location.pathname);

  useEffect(() => {
    setDrawerOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!profileMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!passwordSuccessMessage) {
      return;
    }

    const timer = window.setTimeout(() => {
      setPasswordSuccessMessage(null);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [passwordSuccessMessage]);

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
      setProfileMenuOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const openChangePasswordModal = (fromMobileDrawer = false) => {
    if (fromMobileDrawer) {
      setDrawerOpen(false);
    }
    setProfileMenuOpen(false);
    setChangePasswordOpen(true);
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
        <button
          type="button"
          onClick={() => openChangePasswordModal(isMobileDrawer)}
          className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          <span>Ganti Password</span>
        </button>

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

  const adminInitial = admin?.name?.trim().charAt(0).toUpperCase() || 'A';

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
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8">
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

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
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
                <div ref={profileMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={profileMenuOpen}
                    aria-label="Menu profil Admin"
                    className="inline-flex items-center gap-2 rounded-sm border border-slate-300 bg-white px-2 py-1.5 text-left transition-colors hover:border-[#1E3A8A] sm:px-2.5"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-[#1E3A8A] font-display text-xs font-bold uppercase text-white">
                      {adminInitial}
                    </span>
                    <span className="hidden leading-tight sm:block">
                      <span className="block max-w-[130px] truncate text-xs font-bold text-[#0F172A]">
                        {admin.name}
                      </span>
                      <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                        {admin.role}
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform ${
                        profileMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {profileMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-full z-30 mt-2 w-60 rounded-sm border border-slate-300 bg-white py-1 shadow-lg"
                    >
                      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                        <div className="truncate text-xs font-bold text-[#0F172A]">
                          {admin.name}
                        </div>
                        <div className="truncate font-mono text-[11px] text-slate-500">
                          {admin.email}
                        </div>
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openChangePasswordModal(false)}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-semibold text-[#334155] transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
                      >
                        <KeyRound className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
                        <span>Ganti Password</span>
                      </button>

                      <div className="border-t border-[#E2E8F0]">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleLogout()}
                          disabled={loggingOut}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {loggingOut ? (
                            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                          ) : (
                            <LogOut className="h-4 w-4 shrink-0" />
                          )}
                          <span>{loggingOut ? 'Sedang Keluar...' : 'Keluar'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          {passwordSuccessMessage && (
            <div
              role="status"
              className="fixed inset-x-4 top-[72px] z-30 flex items-center justify-between gap-3 rounded-sm border border-emerald-300 border-l-4 border-l-[#15803D] bg-emerald-50 px-4 py-3 text-sm text-emerald-950 shadow-lg sm:left-auto sm:right-6 sm:w-full sm:max-w-md"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                <span className="font-medium">{passwordSuccessMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setPasswordSuccessMessage(null)}
                aria-label="Tutup notifikasi sukses"
                className="shrink-0 rounded-sm p-1 text-[#15803D] transition-colors hover:bg-emerald-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto min-w-0 max-w-[1280px]">
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onSuccess={(message) => {
          setChangePasswordOpen(false);
          setPasswordSuccessMessage(message);
        }}
      />
    </div>
  );
}
