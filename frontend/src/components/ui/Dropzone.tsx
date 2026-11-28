import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent,
} from 'react';
import {
  Check,
  ImagePlus,
  Move,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
  ZoomIn,
} from 'lucide-react';

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const CROP_VIEWPORT_SIZE = 224;
const CROP_OUTPUT_SIZE = 512;

export interface DropzoneProps {
  label?: string;
  file: File | null;
  existingUrl?: string | null;
  onFileChange: (file: File | null) => void;
  onRemoveExisting?: () => void;
  onCroppingChange?: (isCropping: boolean) => void;
  enableSquareCrop?: boolean;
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
  onCroppingChange,
  enableSquareCrop = false,
  maxSizeMb = 5,
  disabled = false,
  helperText = 'Format JPG, PNG, atau WEBP. Maksimal 5 MB.',
}: DropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  // Cropper state
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [cropSourceUrl, setCropSourceUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [applyingCrop, setApplyingCrop] = useState(false);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);
  const cropImgRef = useRef<HTMLImageElement | null>(null);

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

  useEffect(() => {
    if (!cropFile) {
      setCropSourceUrl(null);
      setNaturalSize(null);
      onCroppingChange?.(false);
      return;
    }

    const url = URL.createObjectURL(cropFile);
    setCropSourceUrl(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    onCroppingChange?.(true);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [cropFile, onCroppingChange]);

  const previewUrl = objectUrl ?? (existingUrl?.trim() ? existingUrl.trim() : null);

  const clampOffset = (
    nextX: number,
    nextY: number,
    nextZoom: number,
    size: { width: number; height: number } | null,
  ) => {
    if (!size) {
      return { x: 0, y: 0 };
    }
    const baseScale = Math.max(CROP_VIEWPORT_SIZE / size.width, CROP_VIEWPORT_SIZE / size.height);
    const effectiveScale = baseScale * nextZoom;
    const maxX = Math.max(0, (size.width * effectiveScale - CROP_VIEWPORT_SIZE) / 2);
    const maxY = Math.max(0, (size.height * effectiveScale - CROP_VIEWPORT_SIZE) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nextX)),
      y: Math.min(maxY, Math.max(-maxY, nextY)),
    };
  };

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
    if (enableSquareCrop) {
      setCropFile(selected);
    } else {
      onFileChange(selected);
    }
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
    setCropFile(null);
    onFileChange(null);
    if (!file && existingUrl && onRemoveExisting) {
      onRemoveExisting();
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!naturalSize || disabled) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || !naturalSize) {
      return;
    }
    const dx = event.clientX - dragStartRef.current.pointerX;
    const dy = event.clientY - dragStartRef.current.pointerY;
    setOffset(
      clampOffset(
        dragStartRef.current.startOffsetX + dx,
        dragStartRef.current.startOffsetY + dy,
        zoom,
        naturalSize,
      ),
    );
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  const handleZoomChange = (nextZoom: number) => {
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom, naturalSize));
  };

  const handleApplyCrop = async () => {
    const imgEl = cropImgRef.current;
    if (!imgEl || !naturalSize || !cropFile || applyingCrop) {
      return;
    }

    setApplyingCrop(true);
    setLocalError(null);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = CROP_OUTPUT_SIZE;
      canvas.height = CROP_OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D context tidak tersedia');
      }

      const baseScale = Math.max(
        CROP_VIEWPORT_SIZE / naturalSize.width,
        CROP_VIEWPORT_SIZE / naturalSize.height,
      );
      const effectiveScale = baseScale * zoom;
      const outRatio = CROP_OUTPUT_SIZE / CROP_VIEWPORT_SIZE;

      const drawWidth = naturalSize.width * effectiveScale * outRatio;
      const drawHeight = naturalSize.height * effectiveScale * outRatio;
      const drawX = (CROP_OUTPUT_SIZE - drawWidth) / 2 + offset.x * outRatio;
      const drawY = (CROP_OUTPUT_SIZE - drawHeight) / 2 + offset.y * outRatio;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CROP_OUTPUT_SIZE, CROP_OUTPUT_SIZE);
      ctx.drawImage(imgEl, drawX, drawY, drawWidth, drawHeight);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.92),
      );
      if (!blob) {
        throw new Error('Gagal merender hasil crop gambar');
      }

      const baseName = cropFile.name.replace(/\.[^.]+$/, '') || 'marketing-avatar';
      const croppedFile = new File([blob], `${baseName}.jpg`, {
        type: 'image/jpeg',
      });

      onFileChange(croppedFile);
      setCropFile(null);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Gagal memproses crop gambar.');
    } finally {
      setApplyingCrop(false);
    }
  };

  const cropRenderSize = naturalSize
    ? (() => {
        const baseScale = Math.max(
          CROP_VIEWPORT_SIZE / naturalSize.width,
          CROP_VIEWPORT_SIZE / naturalSize.height,
        );
        const effectiveScale = baseScale * zoom;
        return {
          width: naturalSize.width * effectiveScale,
          height: naturalSize.height * effectiveScale,
        };
      })()
    : null;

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

      {cropSourceUrl ? (
        <div className="rounded-sm border border-[#1E3A8A]/40 bg-[#F8FAFC] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
              <Move className="h-3.5 w-3.5" />
              <span>Sesuaikan Foto 1:1</span>
            </div>
            <span className="text-[11px] text-[#64748B]">Geser posisi &amp; atur zoom</span>
          </div>

          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ width: CROP_VIEWPORT_SIZE, height: CROP_VIEWPORT_SIZE }}
              className="relative shrink-0 cursor-grab select-none overflow-hidden rounded-sm border-2 border-[#1E3A8A] bg-slate-900 touch-none active:cursor-grabbing"
            >
              <img
                ref={cropImgRef}
                src={cropSourceUrl}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  setNaturalSize({
                    width: img.naturalWidth,
                    height: img.naturalHeight,
                  });
                }}
                style={
                  cropRenderSize
                    ? {
                        width: cropRenderSize.width,
                        height: cropRenderSize.height,
                        maxWidth: 'none',
                        transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                      }
                    : undefined
                }
                className="pointer-events-none absolute left-1/2 top-1/2"
              />
              <div className="pointer-events-none absolute inset-0 border border-white/30">
                <div className="absolute inset-x-0 top-1/3 border-t border-white/25" />
                <div className="absolute inset-x-0 top-2/3 border-t border-white/25" />
                <div className="absolute inset-y-0 left-1/3 border-l border-white/25" />
                <div className="absolute inset-y-0 left-2/3 border-l border-white/25" />
              </div>
            </div>

            <div className="flex w-full flex-1 flex-col justify-between gap-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#334155]">
                  <span className="inline-flex items-center gap-1.5">
                    <ZoomIn className="h-3.5 w-3.5 text-[#1E3A8A]" />
                    Zoom
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                    {zoom.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  disabled={applyingCrop}
                  onChange={(e) => handleZoomChange(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#1E3A8A]"
                />
                <p className="mt-2 text-[11px] leading-relaxed text-[#64748B]">
                  Output akan disimpan dalam format kotak 512×512 px agar tampilan kartu marketing selalu simetris.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleApplyCrop()}
                  disabled={applyingCrop || !naturalSize}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-[#1E3A8A] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#172E6E] disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  {applyingCrop ? 'Memproses...' : 'Terapkan Crop'}
                </button>
                <button
                  type="button"
                  onClick={() => setCropFile(null)}
                  disabled={applyingCrop}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-100 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : previewUrl ? (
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
                ? `${(file.size / 1024).toFixed(0)} KB • Siap diunggah (1:1)`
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
