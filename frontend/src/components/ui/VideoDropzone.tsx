import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Film, RefreshCw, Trash2, UploadCloud } from 'lucide-react';

const ACCEPTED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const ACCEPTED_VIDEO_EXTENSIONS = /\.(mp4|webm|mov)$/i;
const MAX_VIDEO_SIZE_MB = 50;

export interface VideoDropzoneProps {
  label?: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  maxSizeMb?: number;
  disabled?: boolean;
  helperText?: string;
}

export function VideoDropzone({
  label,
  file,
  onFileChange,
  maxSizeMb = MAX_VIDEO_SIZE_MB,
  disabled = false,
  helperText = `Format MP4, WEBM, atau MOV. Maksimal ${MAX_VIDEO_SIZE_MB} MB.`,
}: VideoDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const validateAndSelect = (selected: File | undefined) => {
    if (!selected || disabled) {
      return;
    }

    const hasValidMime = ACCEPTED_VIDEO_MIMES.has(selected.type);
    const hasValidExt = ACCEPTED_VIDEO_EXTENSIONS.test(selected.name);
    if (!hasValidMime && !(selected.type === '' && hasValidExt)) {
      setLocalError('Format video tidak didukung. Gunakan MP4, WEBM, atau MOV.');
      return;
    }

    const maxBytes = maxSizeMb * 1024 * 1024;
    if (selected.size > maxBytes) {
      setLocalError(`Ukuran video terlalu besar. Maksimal ${maxSizeMb} MB.`);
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
        accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
        disabled={disabled}
        onChange={handleInputChange}
        className="sr-only"
      />

      {file && previewUrl ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`space-y-3 rounded-sm border p-3 transition-colors ${
            isDragging ? 'border-[#1E3A8A] bg-blue-50/60' : 'border-slate-300 bg-[#F8FAFC]'
          }`}
        >
          <div className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-black">
            <video
              src={previewUrl}
              controls
              playsInline
              preload="metadata"
              className="max-h-52 w-full object-contain"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#0F172A]">{file.name}</p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#64748B]">
                {(file.size / 1024 / 1024).toFixed(2)} MB • Siap diunggah
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenPicker}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#334155] hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                Ganti Video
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
            {isDragging ? <UploadCloud className="h-5 w-5" /> : <Film className="h-5 w-5" />}
          </div>
          <p className="text-xs font-semibold text-[#0F172A]">
            {isDragging ? 'Lepaskan file video di sini' : 'Klik untuk pilih video atau seret ke sini'}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">{helperText}</p>
        </div>
      )}

      {localError && <p className="text-xs font-medium text-rose-600">{localError}</p>}
    </div>
  );
}
