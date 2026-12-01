import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function ProtectedAdminRoute() {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-4">
        <div className="flex max-w-md items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
            <ShieldCheck className="h-5 w-5 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900">
              Memverifikasi Sesi Admin...
            </div>
            <div className="text-xs text-slate-500">
              Memeriksa autentikasi cookie HttpOnly &amp; token CSRF
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
