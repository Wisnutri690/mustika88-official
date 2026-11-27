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
        <Loader2 className="h-4 w-4 animate-spin text-[#1E3A8A]" />
        <span>{message}</span>
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="rounded-md border border-[#E2E8F0] bg-white p-6">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#1E3A8A]" />
          <span>{message}</span>
        </div>
        <div className="mt-4 space-y-3">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="h-10 w-full animate-pulse rounded-sm bg-slate-100"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-6 py-12 text-center">
      <Loader2 className="h-7 w-7 animate-spin text-[#1E3A8A]" />
      <p className="mt-3 text-sm font-medium text-[#334155]">{message}</p>
    </div>
  );
}
