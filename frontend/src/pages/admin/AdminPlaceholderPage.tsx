interface AdminPlaceholderPageProps {
  title: string;
  routePath: string;
  description: string;
}

export function AdminPlaceholderPage({
  title,
  routePath,
  description,
}: AdminPlaceholderPageProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">
        Phase 1 Skeleton Route — {routePath}
      </div>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
        Admin Workspace menggunakan layout desktop-only (minimum width 1240px, fixed sidebar 250px)
        sesuai PRD Section 5.2. Implementasi UI penuh dan proteksi auth route dilakukan pada Phase 2
        & Phase 3.
      </div>
    </div>
  );
}
