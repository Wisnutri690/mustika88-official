import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Database, RefreshCw, Server, XCircle } from 'lucide-react';
import { getHealthStatus } from '../../services/health.service';
import type { HealthStatusResponse } from '../../types/health';

export function HomePage() {
  const [health, setHealth] = useState<HealthStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkBackend = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke backend API (/api/health).'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void checkBackend();
  }, []);

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          Phase 1 — Project Foundation
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Mustika 88 Integrated Showroom Web Application
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Fondasi Frontend (React + TypeScript + Vite + Tailwind CSS + React Router + Axios) telah
          aktif. Fitur lengkap Official Website akan dibangun pada Phase 4, dan Admin Workspace
          pada Phase 3.
        </p>

        <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Server className="h-4 w-4 text-slate-600" />
              Status Komunikasi Backend & PostgreSQL
            </div>
            <button
              type="button"
              onClick={() => void checkBackend()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Periksa Ulang
            </button>
          </div>

          <div className="mt-4">
            {loading && <p className="text-sm text-slate-600">Memeriksa koneksi ke /api/health...</p>}

            {!loading && error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-medium">Koneksi Backend Gagal</div>
                  <div className="mt-0.5 text-xs">{error}</div>
                </div>
              </div>
            )}

            {!loading && health && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-medium">Backend API: {health.data.status.toUpperCase()}</div>
                    <div className="text-xs">{health.data.service}</div>
                  </div>
                </div>
                <div
                  className={`flex items-center gap-2.5 rounded-lg border p-3 text-sm ${
                    health.data.database === 'connected'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  <Database className="h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-medium">
                      PostgreSQL: {health.data.database.toUpperCase()}
                    </div>
                    <div className="text-xs">
                      {new Date(health.data.timestamp).toLocaleString('id-ID')}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/admin"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Buka Skeleton Admin Workspace
          </Link>
          <Link
            to="/login"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Halaman Login Admin
          </Link>
        </div>
      </div>
    </section>
  );
}
