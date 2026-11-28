import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ImagePlus, RefreshCw, Trash2, UploadCloud } from 'lucide-react';

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface DropzoneProps {
  label?: string;
  file: File | null;
  existingUrl?: string | null;
  onFileChange: (file: File | null) => void;
  onRemoveExisting?: () => void;
  maxSizeMb?: number;
  disabled?: boolean;
  helperText?: string;
}

export function Dropzone({
  label,
  file,
  existingUrl,
  onFileChange,
  onRemoveExisting,
  maxSizeMb = 5,
  disabled = false,
  helperText = 'Format JPG, PNG, atau WEBP. Maksimal 5 MB.',
}: DropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const previewUrl = objectUrl ?? (existingUrl?.trim() ? existingUrl.trim() : null);

  const validateAndSelect = (selected: File | undefined) => {
    if (!selected || disabled) {
      return;
    }

    if (!ACCEPTED_MIME_TYPES.has(selected.type)) {
      setLocalError('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.');
      return;
    }

    const maxBytes = maxSizeMb * 1024 * 1024;
    if (selected.size > maxBytes) {
      setLocalError(`Ukuran file terlalu besar. Maksimal ${maxSizeMb} MB.`);
      return;
    }

    setLocalError(null);
    onFileChange(selected);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    validateAndSelect(selected);
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (disabled) {
      return;
    }
    const dropped = event.dataTransfer.files?.[0];
    validateAndSelect(dropped);
  };

  const handleOpenPicker = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  const handleClear = () => {
    if (disabled) {
      return;
    }
    setLocalError(null);
    onFileChange(null);
    if (!file && existingUrl && onRemoveExisting) {
      onRemoveExisting();
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#334155]">
          {label}
        </label>
      )}

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={handleInputChange}
        className="sr-only"
      />

      {previewUrl ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex items-center gap-4 rounded-sm border p-3 transition-colors ${
            isDragging
              ? 'border-[#1E3A8A] bg-blue-50/60'
              : 'border-slate-300 bg-[#F8FAFC]'
          }`}
        >
          <img
            src={previewUrl}
            alt="Preview foto profil"
            className="h-20 w-20 shrink-0 rounded-sm border border-[#E2E8F0] bg-white object-cover"
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#0F172A]">
              {file ? file.name : 'Foto profil tersimpan'}
            </p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              {file
                ? `${(file.size / 1024 / 1024).toFixed(2)} MB • Siap diunggah`
                : 'Seret file baru ke area ini atau klik Ganti Foto'}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleOpenPicker}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#334155] hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                Ganti Foto
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 rounded-sm border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" />
                Hapus
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={handleOpenPicker}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleOpenPicker();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-sm border-2 border-dashed px-4 py-6 text-center transition-colors ${
            disabled
              ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
              : isDragging
                ? 'border-[#1E3A8A] bg-blue-50/70'
                : 'border-slate-300 bg-[#F8FAFC] hover:border-[#1E3A8A]/70 hover:bg-slate-100/70'
          }`}
        >
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-sm border border-[#E2E8F0] bg-white text-[#1E3A8A]">
            {isDragging ? <UploadCloud className="h-5 w-5" /> : <ImagePlus className="h-5 w-5" />}
          </div>
          <p className="text-xs font-semibold text-[#0F172A]">
            {isDragging ? 'Lepaskan file gambar di sini' : 'Klik untuk pilih foto atau seret ke sini'}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">{helperText}</p>
        </div>
      )}

      {localError && <p className="text-xs font-medium text-rose-600">{localError}</p>}
    </div>
  );
}
