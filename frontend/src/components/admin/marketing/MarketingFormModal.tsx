import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, User } from 'lucide-react';
import { ErrorAlert, Modal } from '../../ui';
import { extractApiError } from '../../../services/api';
import {
  createMarketing,
  updateMarketing,
} from '../../../services/marketing.service';
import type {
  MarketingItem,
  MarketingStatus,
} from '../../../types/marketing';

export interface MarketingFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialMarketing?: MarketingItem | null;
  onClose: () => void;
  onSuccess: (marketing: MarketingItem, mode: 'create' | 'edit') => void;
}

export function MarketingFormModal({
  isOpen,
  mode,
  initialMarketing,
  onClose,
  onSuccess,
}: MarketingFormModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [bio, setBio] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [status, setStatus] = useState<MarketingStatus>('ACTIVE');
  const [isActive, setIsActive] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setErrorMessage(null);
    setErrorCode(undefined);

    if (mode === 'edit' && initialMarketing) {
      setName(initialMarketing.name);
      setPhone(initialMarketing.phone ?? '');
      setPhotoUrl(initialMarketing.photoUrl ?? '');
      setBio(initialMarketing.bio ?? '');
      setSortOrder(String(initialMarketing.sortOrder));
      setStatus(initialMarketing.status);
      setIsActive(initialMarketing.isActive);
    } else {
      setName('');
      setPhone('');
      setPhotoUrl('');
      setBio('');
      setSortOrder('0');
      setStatus('ACTIVE');
      setIsActive(true);
    }
  }, [isOpen, mode, initialMarketing]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setErrorCode(undefined);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Nama marketing minimal 2 karakter.');
      return;
    }

    const parsedOrder = Number(sortOrder);
    if (!Number.isInteger(parsedOrder) || parsedOrder < 0 || parsedOrder > 10000) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('sortOrder Round Robin harus berupa angka bulat antara 0 sampai 10000.');
      return;
    }

    const payload = {
      name: trimmedName,
      phone: phone.trim() || null,
      photoUrl: photoUrl.trim() || null,
      bio: bio.trim() || null,
      status,
      isActive,
      sortOrder: parsedOrder,
    };

    setSubmitting(true);
    try {
      const saved =
        mode === 'create'
          ? await createMarketing(payload)
          : await updateMarketing(initialMarketing!.id, payload);
      onSuccess(saved, mode);
    } catch (err) {
      const parsed = extractApiError(
        err,
        mode === 'create'
          ? 'Gagal menambahkan data marketing baru.'
          : 'Gagal memperbarui data marketing.'
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? () => undefined : onClose}
      closeOnBackdrop={!submitting}
      maxWidth="lg"
      title={mode === 'create' ? 'Tambah Tim Marketing' : 'Edit Profil Marketing'}
      subtitle="Atur profil tim marketing, urutan rotasi Round Robin, status kehadiran, dan status keaktifan."
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="marketing-form"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'create' ? 'Simpan Marketing' : 'Simpan Perubahan'}
          </button>
        </>
      }
    >
      <form
        id="marketing-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4"
      >
        {errorMessage && (
          <ErrorAlert
            message={errorMessage}
            code={errorCode}
            onDismiss={() => setErrorMessage(null)}
          />
        )}

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-8">
            <label
              htmlFor="marketing-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Nama Lengkap <span className="text-rose-600">*</span>
            </label>
            <input
              id="marketing-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="col-span-4">
            <label
              htmlFor="marketing-sort-order"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Urutan Round Robin
            </label>
            <input
              id="marketing-sort-order"
              type="number"
              required
              min={0}
              max={10000}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-6">
            <label
              htmlFor="marketing-phone"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Nomor Telepon Internal (Opsional)
            </label>
            <input
              id="marketing-phone"
              type="text"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Hanya terlihat oleh Admin; tidak pernah diekspos ke publik.
            </p>
          </div>

          <div className="col-span-6">
            <label
              htmlFor="marketing-status"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Status Kehadiran
            </label>
            <select
              id="marketing-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as MarketingStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            >
              <option value="ACTIVE">ACTIVE (Eligible Round Robin)</option>
              <option value="OFFLINE">OFFLINE (Dilewati Round Robin)</option>
              <option value="ON_LEAVE">ON_LEAVE (Dilewati Round Robin)</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="marketing-photo-url"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            URL Foto Profil (Opsional)
          </label>
          <div className="flex items-center gap-3">
            {photoUrl.trim().startsWith('http') ? (
              <img
                src={photoUrl.trim()}
                alt="Preview avatar"
                className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-400">
                <User className="h-4 w-4" />
              </div>
            )}
            <input
              id="marketing-photo-url"
              type="url"
              maxLength={1000}
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="marketing-bio"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Bio / Spesialisasi Singkat (Opsional)
          </label>
          <textarea
            id="marketing-bio"
            rows={3}
            maxLength={1000}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Contoh: Spesialis kendaraan niaga ringan dan mobil keluarga..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
          />
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <input
            id="marketing-is-active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-accent focus:ring-amber-600"
          />
          <label
            htmlFor="marketing-is-active"
            className="text-sm font-medium text-slate-800"
          >
            <span className="font-semibold">Akun Tim Aktif (`isActive`)</span> —
            nonaktifkan jika sales sudah tidak bertugas tanpa menghapus histori
            transaksi &amp; lead.
          </label>
        </div>
      </form>
    </Modal>
  );
}
