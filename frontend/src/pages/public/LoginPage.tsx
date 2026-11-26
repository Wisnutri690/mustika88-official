import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

export function LoginPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Admin Login</h1>
        <p className="mt-2 text-sm text-slate-600">
          Route <code className="rounded bg-slate-100 px-1 py-0.5">/login</code> disiapkan pada
          Phase 1 Foundation. Autentikasi JWT HttpOnly Cookie & proteksi CSRF akan diimplementasikan
          pada Phase 2 & Phase 3.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </section>
  );
}
