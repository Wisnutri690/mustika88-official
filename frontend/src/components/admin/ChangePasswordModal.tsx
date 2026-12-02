import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { extractApiError } from '../../services/api';
import { changeAdminPassword } from '../../services/auth.service';
import { ErrorAlert, Modal } from '../ui';

export interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ChangePasswordModal({
  isOpen,
  onClose,
  onSuccess,
}: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setErrorMessage(null);
      setErrorCode(undefined);
      return;
    }

    setErrorMessage(null);
    setErrorCode(undefined);
  }, [isOpen]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setErrorCode(undefined);

    if (!currentPassword) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Password lama wajib diisi.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Password baru minimal 8 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Konfirmasi password baru tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await changeAdminPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      onSuccess(result.message || 'Password berhasil diperbarui.');
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memperbarui password admin.');
      const firstFieldError =
        parsed.fieldErrors?.currentPassword?.[0] ??
        parsed.fieldErrors?.newPassword?.[0] ??
        parsed.fieldErrors?.confirmPassword?.[0];

      setErrorCode(parsed.code);
      setErrorMessage(
        parsed.code === 'VALIDATION_ERROR' && firstFieldError
          ? firstFieldError
          : parsed.message,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? () => undefined : onClose}
      closeOnBackdrop={!submitting}
      maxWidth="md"
      title="Ganti Password"
      subtitle="Perbarui kata sandi akun administrator yang sedang login."
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="w-full rounded-sm border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#334155] transition-colors hover:bg-slate-100 disabled:opacity-50 sm:w-auto"
          >
            Batal
          </button>
          <button
            type="submit"
            form="change-password-form"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#EA580C] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            <span>{submitting ? 'Menyimpan...' : 'Simpan Password'}</span>
          </button>
        </>
      }
    >
      <form
        id="change-password-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4"
      >
        {errorMessage && (
          <ErrorAlert
            title="Gagal Mengganti Password"
            message={errorMessage}
            code={errorCode}
            onDismiss={() => setErrorMessage(null)}
          />
        )}

        <div>
          <label
            htmlFor="admin-current-password"
            className="mb-1.5 block text-xs font-semibold text-[#334155]"
          >
            Password Lama <span className="text-rose-600">*</span>
          </label>
          <div className="relative">
            <input
              id="admin-current-password"
              type={showCurrentPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              disabled={submitting}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Masukkan password saat ini"
              className="w-full rounded-sm border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#1E3A8A] disabled:bg-slate-100"
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword((prev) => !prev)}
              disabled={submitting}
              aria-label={
                showCurrentPassword
                  ? 'Sembunyikan password lama'
                  : 'Tampilkan password lama'
              }
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 transition-colors hover:text-[#0F172A] disabled:opacity-50"
            >
              {showCurrentPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-new-password"
            className="mb-1.5 block text-xs font-semibold text-[#334155]"
          >
            Password Baru <span className="text-rose-600">*</span>
          </label>
          <div className="relative">
            <input
              id="admin-new-password"
              type={showNewPassword ? 'text' : 'password'}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              disabled={submitting}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full rounded-sm border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#1E3A8A] disabled:bg-slate-100"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              disabled={submitting}
              aria-label={
                showNewPassword
                  ? 'Sembunyikan password baru'
                  : 'Tampilkan password baru'
              }
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 transition-colors hover:text-[#0F172A] disabled:opacity-50"
            >
              {showNewPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Gunakan minimal 8 karakter untuk keamanan akun.
          </p>
        </div>

        <div>
          <label
            htmlFor="admin-confirm-password"
            className="mb-1.5 block text-xs font-semibold text-[#334155]"
          >
            Konfirmasi Password Baru <span className="text-rose-600">*</span>
          </label>
          <div className="relative">
            <input
              id="admin-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              disabled={submitting}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full rounded-sm border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#1E3A8A] disabled:bg-slate-100"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              disabled={submitting}
              aria-label={
                showConfirmPassword
                  ? 'Sembunyikan konfirmasi password baru'
                  : 'Tampilkan konfirmasi password baru'
              }
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 transition-colors hover:text-[#0F172A] disabled:opacity-50"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
