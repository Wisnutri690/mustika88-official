import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import { AlertCircle, ImageUp, Loader2, RefreshCw, Trash2 } from 'lucide-react';

const ACCEPTED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_LOGO_SIZE_MB = 2;
const MAX_LOGO_SIZE_BYTES = MAX_LOGO_SIZE_MB * 1024 * 1024;

const CHECKERBOARD_STYLE = {
  backgroundColor: '#FFFFFF',
  backgroundImage:
    'linear-gradient(45deg, #E2E8F0 25%, transparent 25%), linear-gradient(-45deg, #E2E8F0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #E2E8F0 75%), linear-gradient(-45deg, transparent 75%, #E2E8F0 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
};

interface LogoUploadFieldProps {
  currentUrl: string;
  uploading: boolean;
  disabled?: boolean;
  errorMessage: string | null;
  onUpload: (file: File) => Promise<boolean>;
  onClientError: (message: string | null) => void;
  onRemove: () => void;
}

export function LogoUploadField({
  currentUrl,
  uploading,
  disabled = false,
  errorMessage,
  onUpload,
  onClientError,
  onRemove,
}: LogoUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const isBusy = uploading || disabled;
  const previewUrl = localPreview ?? (currentUrl.trim() || null);

  const openPicker = () => {
    if (!isBusy) inputRef.current?.click();
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
      onClientError('Format file tidak didukung. Gunakan PNG, JPG, WEBP, atau SVG.');
      return;
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      onClientError(
        `Ukuran file ${(file.size / 1024 / 1024).toFixed(1)} MB melebihi batas maksimal ${MAX_LOGO_SIZE_MB} MB.`
      );
      return;
    }

    onClientError(null);
    setLocalPreview(URL.createObjectURL(file));
    await onUpload(file);
    // Berhasil: currentUrl kini berisi URL publik dari server.
    // Gagal: kembali ke logo sebelumnya.
    setLocalPreview(null);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    void handleFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isBusy) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isBusy) return;
    void handleFile(event.dataTransfer.files?.[0]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openPicker();
    }
  };

  const handleRemove = () => {
    setLocalPreview(null);
    onClientError(null);
    onRemove();
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold text-[#334155]">
        Logo Website (Opsional)
      </span>

      <input
        ref={inputRef}
        id="setting-logo-file"
        type="file"
        accept={ACCEPTED_LOGO_TYPES.join(',')}
        onChange={handleInputChange}
        disabled={isBusy}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch">
        <div
          className="relative flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-300 sm:h-auto sm:min-h-[8rem] sm:w-44"
          style={CHECKERBOARD_STYLE}
        >
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Preview logo website"
              className="max-h-24 max-w-[85%] object-contain"
            />
          ) : (
            <span className="rounded-sm bg-white/90 px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Belum ada logo
            </span>
          )}

          {uploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-white/80 text-xs font-semibold text-[#1E3A8A]">
              <Loader2 className="h-5 w-5 animate-spin" />
              Mengunggah...
            </div>
          )}
        </div>

        <div
          role="button"
          tabIndex={isBusy ? -1 : 0}
          aria-label="Pilih atau tarik file logo ke sini"
          aria-disabled={isBusy}
          onClick={openPicker}
          onKeyDown={handleKeyDown}
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex min-h-[8rem] flex-1 flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed px-4 py-5 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]/40 ${
            isBusy
              ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-70'
              : isDragging
                ? 'cursor-copy border-[#EA580C] bg-orange-50'
                : 'cursor-pointer border-slate-300 bg-[#F8FAFC] hover:border-[#1E3A8A] hover:bg-blue-50/40'
          }`}
        >
          <ImageUp
            className={`h-6 w-6 ${isDragging ? 'text-[#EA580C]' : 'text-[#1E3A8A]'}`}
          />
          <p className="text-sm font-semibold text-[#0F172A]">
            {isDragging ? 'Lepaskan file di sini' : 'Klik atau tarik file logo ke sini'}
          </p>
          <p className="text-[11px] text-slate-500">
            PNG, JPG, WEBP, atau SVG &middot; maks. {MAX_LOGO_SIZE_MB} MB
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={openPicker}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 rounded-sm border border-[#1E3A8A] bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {uploading ? 'Mengunggah...' : previewUrl ? 'Ganti Logo' : 'Pilih Logo'}
        </button>
        {previewUrl && !uploading && (
          <button
            type="button"
            onClick={handleRemove}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus Logo
          </button>
        )}
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="mt-2 flex items-start gap-1.5 text-xs font-medium text-rose-600"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </p>
      )}
    </div>
  );
}
