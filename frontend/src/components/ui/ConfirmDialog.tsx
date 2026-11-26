import type { ReactNode } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';
import { ErrorAlert } from './ErrorAlert';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  loading?: boolean;
  errorMessage?: string | null;
}

const CONFIRM_BTN_MAP: Record<NonNullable<ConfirmDialogProps['variant']>, string> = {
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  warning: 'bg-amber-600 text-white hover:bg-amber-700',
  primary: 'bg-slate-900 text-white hover:bg-slate-800',
};

const ICON_WRAP_MAP: Record<NonNullable<ConfirmDialogProps['variant']>, string> = {
  danger: 'bg-rose-100 text-rose-600',
  warning: 'bg-amber-100 text-amber-700',
  primary: 'bg-slate-100 text-slate-700',
};

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'danger',
  loading = false,
  errorMessage = null,
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => undefined : onClose}
      title={title}
      maxWidth="md"
      closeOnBackdrop={!loading}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={loading}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${CONFIRM_BTN_MAP[variant]}`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${ICON_WRAP_MAP[variant]}`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="text-sm leading-relaxed text-slate-600">
            {description}
          </div>
        </div>

        {errorMessage && <ErrorAlert message={errorMessage} />}
      </div>
    </Modal>
  );
}
