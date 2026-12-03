import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { extractApiError } from '../../../services/api';
import {
  createMarketing,
  updateMarketing,
} from '../../../services/marketing.service';
import type {
  MarketingItem,
  MarketingStatus,
} from '../../../types/marketing';
import { Dropzone, ErrorAlert, Modal } from '../../ui';

export interface MarketingFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialMarketing?: MarketingItem | null;
  suggestedSortOrder?: number;
  onClose: () => void;
  onSuccess: (marketing: MarketingItem, mode: 'create' | 'edit') => void;
}

export function MarketingFormModal({
  isOpen,
  mode,
  initialMarketing,
  suggestedSortOrder = 1,
  onClose,
  onSuccess,
}: MarketingFormModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [bio, setBio] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [status, setStatus] = useState<MarketingStatus>('ACTIVE');
  const [isActive, setIsActive] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [isCroppingPhoto, setIsCroppingPhoto] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setErrorMessage(null);
    setErrorCode(undefined);
    setPhotoFile(null);
    setPhotoRemoved(false);

    if (mode === 'edit' && initialMarketing) {
      setName(initialMarketing.name);
      setPhone(initialMarketing.phone ?? '');
      setExistingPhotoUrl(initialMarketing.photoUrl ?? null);
      setBio(initialMarketing.bio ?? '');
      setSortOrder(String(initialMarketing.sortOrder));
      setStatus(initialMarketing.status);
      setIsActive(initialMarketing.isActive);
    } else {
      setName('');
      setPhone('');
      setExistingPhotoUrl(null);
      setBio('');
      setSortOrder(String(suggestedSortOrder));
      setStatus('ACTIVE');
      setIsActive(true);
    }
  }, [isOpen, mode, initialMarketing, suggestedSortOrder]);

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
      setErrorMessage('Urutan tampil harus angka bulat antara 0 dan 10000.');
      return;
    }

    const payload = {
      name: trimmedName,
      phone: phone.trim() || null,
      photo: photoFile,
      photoUrl: photoFile ? undefined : photoRemoved ? null : undefined,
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
          : 'Gagal memperbarui data marketing.',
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
      title={mode === 'create' ? 'Tambah Marketing' : 'Edit Profil Marketing'}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-sm border border-slate-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:bg-slate-100 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="marketing-form"
            disabled={submitting || isCroppingPhoto}
            className="inline-flex items-center gap-2 rounded-sm bg-[#EA580C] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Simpan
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-8">
            <label
              htmlFor="marketing-name"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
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
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="marketing-sort-order"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Urutan Tampil
            </label>
            <input
              id="marketing-sort-order"
              type="number"
              required
              min={0}
              max={10000}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Angka kecil tampil paling atas (1, 2, 3...).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="marketing-phone"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Nomor WhatsApp
            </label>
            <input
              id="marketing-phone"
              type="text"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div>
            <label
              htmlFor="marketing-status"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Status
            </label>
            <select
              id="marketing-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as MarketingStatus)}
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="OFFLINE">OFFLINE</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
            </select>
          </div>
        </div>

        <Dropzone
          label="Foto Profil (Opsional)"
          file={photoFile}
          existingUrl={existingPhotoUrl}
          enableSquareCrop
          disabled={submitting}
          onCroppingChange={setIsCroppingPhoto}
          onFileChange={(file) => {
            setPhotoFile(file);
            if (file) {
              setPhotoRemoved(false);
            }
          }}
          onRemoveExisting={() => {
            setExistingPhotoUrl(null);
            setPhotoRemoved(true);
          }}
        />

        <div>
          <label
            htmlFor="marketing-bio"
            className="mb-1.5 block text-xs font-semibold text-[#334155]"
          >
            Catatan / Spesialisasi (Opsional)
          </label>
          <textarea
            id="marketing-bio"
            rows={2}
            maxLength={1000}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Contoh: Spesialis Canter, Dump Truck, Engkel & Tronton..."
            className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <label
          htmlFor="marketing-is-active"
          className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#0F172A]"
        >
          <input
            id="marketing-is-active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded-sm border-slate-300 text-[#1E3A8A]"
          />
          <span>Akun Marketing Aktif</span>
        </label>
      </form>
    </Modal>
  );
}
