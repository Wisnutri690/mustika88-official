import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { ErrorAlert, LoadingState } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { extractApiError } from '../../services/api';

interface LocationStateWithFrom {
  from?: {
    pathname?: string;
    search?: string;
  };
}

function resolvePostLoginPath(state: unknown): string {
  const from = (state as LocationStateWithFrom | null)?.from;
  if (from?.pathname && from.pathname.startsWith('/admin')) {
    return `${from.pathname}${from.search ?? ''}`;
  }
  return '/admin';
}

export function LoginPage() {
  const { isAuthenticated, isBootstrapping, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  const redirectTarget = resolvePostLoginPath(location.state);

  if (isBootstrapping) {
    return (
      <section className="mx-auto max-w-md px-4 py-16">
        <LoadingState message="Memeriksa sesi autentikasi admin..." />
      </section>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setErrorCode(undefined);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Email dan password Admin wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const apiError = extractApiError(
        err,
        'Gagal masuk ke Admin Workspace. Silakan periksa kembali kredensial Anda.'
      );
      setErrorCode(apiError.code);
      setErrorMessage(apiError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-amber-400">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Admin Login</h1>
            <p className="text-xs font-medium text-slate-500">
              Mustika 88 — Showroom Truk &amp; Angkutan
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-xs text-amber-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p className="leading-relaxed">
            Portal ini khusus untuk <span className="font-semibold">Admin Showroom</span>.
            Autentikasi dilindungi cookie <span className="font-mono">HttpOnly</span> dan
            proteksi CSRF.
          </p>
        </div>

        {errorMessage && (
          <div className="mt-5">
            <ErrorAlert
              title="Login Gagal"
              message={errorMessage}
              code={errorCode}
              onDismiss={() => setErrorMessage(null)}
            />
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Email Admin
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mustika88.id"
                disabled={submitting}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition-colors focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password admin"
                disabled={submitting}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition-colors focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Memverifikasi...' : 'Masuk ke Admin Workspace'}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Official Website
          </Link>
        </div>
      </div>
    </section>
  );
}
