import { AlertCircle, RefreshCw, X } from 'lucide-react';

export interface ErrorAlertProps {
  title?: string;
  message: string;
  code?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function ErrorAlert({
  title = 'Terjadi Kesalahan',
  message,
  code,
  onRetry,
  onDismiss,
}: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-4 rounded-sm border border-rose-300 border-l-4 border-l-rose-600 bg-rose-50 px-4 py-3.5 text-rose-950"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">{title}</span>
            {code && (
              <span className="rounded-sm bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-800">
                {code}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-rose-800">{message}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-sm border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba Lagi
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup pesan error"
            className="rounded-sm p-1 text-rose-500 hover:bg-rose-100 hover:text-rose-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
