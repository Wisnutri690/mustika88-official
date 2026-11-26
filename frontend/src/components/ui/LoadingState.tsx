import { Loader2 } from 'lucide-react';

export interface LoadingStateProps {
  message?: string;
  variant?: 'card' | 'inline' | 'table';
  rows?: number;
}

export function LoadingState({
  message = 'Memuat data...',
  variant = 'card',
  rows = 4,
}: LoadingStateProps) {
  if (variant === 'inline') {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
        <span>{message}</span>
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
          <span>{message}</span>
        </div>
        <div className="mt-4 space-y-3">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="h-10 w-full animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
      <Loader2 className="h-7 w-7 animate-spin text-amber-700" />
      <p className="mt-3 text-sm font-medium text-slate-700">{message}</p>
    </div>
  );
}
