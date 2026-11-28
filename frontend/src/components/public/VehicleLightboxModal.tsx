import { useCallback, useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface LightboxPhotoItem {
  id: string;
  url: string;
  isPrimary?: boolean;
}

export interface VehicleLightboxModalProps {
  isOpen: boolean;
  photos: LightboxPhotoItem[];
  currentIndex: number;
  vehicleName: string;
  onClose: () => void;
  onIndexChange: (nextIndex: number) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export function VehicleLightboxModal({
  isOpen,
  photos,
  currentIndex,
  vehicleName,
  onClose,
  onIndexChange,
}: VehicleLightboxModalProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const safeIndex =
    photos.length > 0 ? Math.max(0, Math.min(currentIndex, photos.length - 1)) : 0;
  const activePhoto = photos[safeIndex] ?? null;

  const resetZoom = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setIsDragging(false);
    dragStartRef.current = null;
  }, []);

  useEffect(() => {
    resetZoom();
  }, [safeIndex, isOpen, resetZoom]);

  const handlePrev = useCallback(() => {
    if (photos.length <= 1) {
      return;
    }
    onIndexChange((safeIndex - 1 + photos.length) % photos.length);
  }, [photos.length, safeIndex, onIndexChange]);

  const handleNext = useCallback(() => {
    if (photos.length <= 1) {
      return;
    }
    onIndexChange((safeIndex + 1) % photos.length);
  }, [photos.length, safeIndex, onIndexChange]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, handlePrev, handleNext]);

  if (!isOpen || !activePhoto) {
    return null;
  }

  const updateZoom = (nextZoom: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    if (clamped <= 1) {
      setOffset({ x: 0, y: 0 });
    }
  };

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.25 : -0.25;
    updateZoom(zoom + delta);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || zoom <= 1) {
      return;
    }
    const dx = event.clientX - dragStartRef.current.pointerX;
    const dy = event.clientY - dragStartRef.current.pointerY;
    const maxPan = 280 * (zoom - 1);
    setOffset({
      x: Math.max(-maxPan, Math.min(maxPan, dragStartRef.current.startX + dx)),
      y: Math.max(-maxPan, Math.min(maxPan, dragStartRef.current.startY + dy)),
    });
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      setIsDragging(false);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Galeri foto ${vehicleName}`}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white select-none"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="rounded-sm bg-white/10 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-white">
            {safeIndex + 1} / {photos.length}
          </span>
          <span className="hidden truncate text-sm font-semibold text-slate-200 sm:inline">
            {vehicleName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => updateZoom(zoom - ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Perkecil"
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <span className="min-w-[48px] text-center font-mono text-xs font-semibold tabular-nums text-slate-200">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={() => updateZoom(zoom + ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Perbesar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={resetZoom}
            disabled={zoom === 1 && offset.x === 0 && offset.y === 0}
            aria-label="Reset zoom"
            className="inline-flex h-8 items-center gap-1 rounded-sm border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">100%</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup galeri"
            className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded-sm bg-[#EA580C] text-white hover:bg-[#C2410C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => updateZoom(zoom > 1 ? 1 : 2)}
        className={`relative flex flex-1 items-center justify-center overflow-hidden px-4 py-4 touch-none ${
          zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
      >
        <img
          src={activePhoto.url}
          alt={`${vehicleName} foto ${safeIndex + 1}`}
          draggable={false}
          onClick={() => {
            if (zoom === 1) {
              updateZoom(2);
            }
          }}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 160ms ease-out',
          }}
          className="max-h-full max-w-full object-contain"
        />

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              aria-label="Foto sebelumnya"
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-sm hover:bg-black/85 sm:left-5"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              aria-label="Foto berikutnya"
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-sm hover:bg-black/85 sm:right-5"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      {photos.length > 1 && (
        <div className="border-t border-white/10 bg-black/80 px-4 py-3">
          <div className="mx-auto flex max-w-4xl items-center justify-center gap-2 overflow-x-auto pb-1">
            {photos.map((photo, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => onIndexChange(idx)}
                  aria-label={`Pilih foto ${idx + 1}`}
                  className={`h-14 w-16 shrink-0 overflow-hidden rounded-sm border-2 bg-slate-900 transition-all ${
                    isActive
                      ? 'border-[#EA580C] opacity-100 ring-1 ring-[#EA580C]'
                      : 'border-white/20 opacity-55 hover:border-white/60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={photo.url}
                    alt={`Thumbnail ${idx + 1}`}
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
