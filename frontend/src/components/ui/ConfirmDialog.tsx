import type { ReactNode } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { ErrorAlert } from './ErrorAlert';
import { Modal } from './Modal';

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
  warning: 'bg-[#EA580C] text-white hover:bg-[#C2410C]',
  primary: 'bg-[#1E3A8A] text-white hover:bg-[#1D4ED8]',
};

const ICON_WRAP_MAP: Record<NonNullable<ConfirmDialogProps['variant']>, string> = {
  danger: 'bg-rose-100 text-rose-700',
  warning: 'bg-orange-100 text-[#EA580C]',
  primary: 'bg-blue-100 text-[#1E3A8A]',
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
            className="rounded-sm border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:bg-slate-100 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={loading}
            className={`inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-bold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-60 ${CONFIRM_BTN_MAP[variant]}`}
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
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-sm ${ICON_WRAP_MAP[variant]}`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="text-sm leading-relaxed text-[#334155]">
            {description}
          </div>
        </div>

        {errorMessage && <ErrorAlert message={errorMessage} />}
      </div>
    </Modal>
  );
}
