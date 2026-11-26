import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Bell,
  Car,
  Image as ImageIcon,
  LayoutDashboard,
  Settings,
  TrendingUp,
  Users,
  ArrowLeft,
} from 'lucide-react';

const adminNavItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/vehicles', label: 'Vehicles', icon: Car },
  { to: '/admin/media', label: 'Vehicle Media', icon: ImageIcon },
  { to: '/admin/sales', label: 'Sales Monitoring', icon: TrendingUp },
  { to: '/admin/notifications', label: 'Notification Log', icon: Bell },
  { to: '/admin/marketing', label: 'Marketing Team', icon: Users },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings },
];

/**
 * Admin Workspace Layout (PRD Section 5.2):
 * Strict Desktop-Only Design: minimum width 1240px, fixed left sidebar 250px,
 * horizontal scroll apabila viewport di bawah 1240px.
 */
export function AdminLayout() {
  return (
    <div className="min-h-screen w-full overflow-x-auto bg-slate-100">
      <div className="flex min-h-screen min-w-[1240px]">
        <aside className="fixed inset-y-0 left-0 z-20 flex w-[250px] flex-col border-r border-slate-800 bg-slate-900 text-slate-100">
          <div className="border-b border-slate-800 px-5 py-5">
            <div className="text-base font-semibold tracking-tight text-white">Mustika 88</div>
            <div className="mt-0.5 text-xs text-slate-400">Admin Workspace (Desktop-Only)</div>
          </div>

          <nav className="flex-1 space-y-1 px-3 py-4">
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="border-t border-slate-800 p-4">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Official Website
            </Link>
          </div>
        </aside>

        <div className="ml-[250px] flex-1 p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
