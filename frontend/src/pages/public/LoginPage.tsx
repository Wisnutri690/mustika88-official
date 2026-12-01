import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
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
      <section
        role="status"
        aria-busy="true"
        className="mx-auto max-w-md px-4 py-16"
      >
        <div className="h-72 animate-pulse rounded-none border border-[#D4D4D8] bg-[#F8F9FA] motion-reduce:animate-none" />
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
        'Gagal masuk ke Admin Workspace. Silakan periksa kembali kredensial Anda.',
      );
      setErrorCode(apiError.code);
      setErrorMessage(apiError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="min-h-full w-full bg-[#F8F9FA] py-14">
      <div className="mx-auto max-w-md px-4">
        <div className="rounded-none border border-[#D4D4D8] border-t-[3px] border-t-[#1E3A8A] bg-white p-7 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-none border border-[#1E3A8A] bg-[#1E3A8A] text-white">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-black uppercase text-[#0A0A0A]">
                ADMIN LOGIN
              </h1>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
                MUSTIKA 88 // INTERNAL PORTAL
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-none border border-[#D4D4D8] border-l-[3px] border-l-[#EA580C] bg-[#F8F9FA] px-3.5 py-3 text-xs text-[#0A0A0A]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]"
              aria-hidden="true"
            />
            <p className="leading-relaxed text-[#52525B]">
              Portal khusus{' '}
              <span className="font-semibold text-[#0A0A0A]">
                Admin Showroom
              </span>
              . Autentikasi dilindungi cookie{' '}
              <span className="font-mono text-[#0A0A0A]">HttpOnly</span> dan
              proteksi CSRF.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-none border border-[#EA580C] border-l-[3px] bg-[#FFF7ED] p-3.5 text-xs text-[#0A0A0A]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="font-mono font-bold uppercase tracking-wider">
                  LOGIN GAGAL
                </div>
                <p className="mt-0.5 leading-relaxed text-[#52525B]">
                  {errorMessage}
                </p>
                {errorCode && (
                  <div className="mt-1 font-mono text-[10px] text-[#52525B]">
                    KODE: {errorCode}
                  </div>
                )}
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="mt-6 space-y-4"
          >
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0A0A0A]"
              >
                EMAIL ADMIN
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]"
                  aria-hidden="true"
                />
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
                  className="w-full rounded-none border border-[#D4D4D8] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#0A0A0A] placeholder:text-[#71717A] outline-none focus:border-[#1E3A8A] focus:ring-1 focus:ring-[#1E3A8A] disabled:bg-[#F8F9FA]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0A0A0A]"
              >
                PASSWORD
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]"
                  aria-hidden="true"
                />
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
                  className="w-full rounded-none border border-[#D4D4D8] bg-white py-2.5 pl-10 pr-10 text-sm text-[#0A0A0A] placeholder:text-[#71717A] outline-none focus:border-[#1E3A8A] focus:ring-1 focus:ring-[#1E3A8A] disabled:bg-[#F8F9FA]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? 'Sembunyikan password'
                      : 'Tampilkan password'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-none p-1 text-[#52525B] hover:bg-[#F8F9FA] hover:text-[#0A0A0A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-none border border-[#1E3A8A] bg-[#1E3A8A] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? 'MEMVERIFIKASI...'
                  : 'MASUK KE ADMIN WORKSPACE'}
              </span>
            </button>
          </form>

          <div className="mt-6 border-t border-[#E5E7EB] pt-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#52525B] transition-colors duration-150 hover:text-[#1E3A8A] motion-reduce:transition-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>KEMBALI KE BERANDA</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
