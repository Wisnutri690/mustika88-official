import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export interface LightboxPhotoItem {
  id: string;
  url: string;
  isPrimary?: boolean;
}

export interface PhotoDimensionsMap {
  [photoId: string]: { width: number; height: number };
}

export interface VehicleLightboxModalProps {
  isOpen: boolean;
  photos: LightboxPhotoItem[];
  currentIndex: number;
  vehicleName: string;
  photoDimensions?: PhotoDimensionsMap;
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
  photoDimensions,
  onClose,
  onIndexChange,
}: VehicleLightboxModalProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [localDimensions, setLocalDimensions] = useState<PhotoDimensionsMap>({});

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);
  const gestureRef = useRef<{
    pointerId: number;
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
    mode: 'pan' | 'swipe';
  } | null>(null);

  const safeIndex =
    photos.length > 0
      ? Math.max(0, Math.min(currentIndex, photos.length - 1))
      : 0;
  const activePhoto = photos[safeIndex] ?? null;
  const activeDim = activePhoto
    ? (photoDimensions?.[activePhoto.id] ?? localDimensions[activePhoto.id])
    : undefined;

  const handleImageDimensionLoad = useCallback(
    (photoId: string, imgElement: HTMLImageElement) => {
      const { naturalWidth, naturalHeight } = imgElement;
      if (!naturalWidth || !naturalHeight) {
        return;
      }
      setLocalDimensions((prev) => {
        const existing = prev[photoId];
        if (
          existing &&
          existing.width === naturalWidth &&
          existing.height === naturalHeight
        ) {
          return prev;
        }
        return {
          ...prev,
          [photoId]: { width: naturalWidth, height: naturalHeight },
        };
      });
    },
    [],
  );

  const resetZoom = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setIsDragging(false);
    gestureRef.current = null;
  }, []);

  useEffect(() => {
    resetZoom();
  }, [safeIndex, isOpen, resetZoom]);

  useEffect(() => {
    if (!isOpen || !activeThumbRef.current) {
      return;
    }
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    activeThumbRef.current.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [safeIndex, isOpen]);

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

    const previousFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) {
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocused?.focus();
    };
  }, [isOpen, onClose, handlePrev, handleNext]);

  if (!isOpen || !activePhoto) {
    return null;
  }

  const updateZoom = (nextZoom: number) => {
    const clamped = Math.max(
      MIN_ZOOM,
      Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))),
    );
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
    if ((event.target as HTMLElement).closest('button')) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const mode = zoom > 1 ? 'pan' : 'swipe';
    if (mode === 'pan') {
      setIsDragging(true);
    }
    gestureRef.current = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: offset.x,
      startY: offset.y,
      mode,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }
    if (gesture.mode !== 'pan' || zoom <= 1) {
      return;
    }
    const dx = event.clientX - gesture.pointerX;
    const dy = event.clientY - gesture.pointerY;
    const stageWidth = stageRef.current?.clientWidth ?? 560;
    const stageHeight = stageRef.current?.clientHeight ?? 560;
    const maxPanX = (stageWidth * (zoom - 1)) / 2;
    const maxPanY = (stageHeight * (zoom - 1)) / 2;
    setOffset({
      x: Math.max(-maxPanX, Math.min(maxPanX, gesture.startX + dx)),
      y: Math.max(-maxPanY, Math.min(maxPanY, gesture.startY + dy)),
    });
  };

  const releaseGesture = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }
    gestureRef.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }
    const dx = event.clientX - gesture.pointerX;
    const dy = event.clientY - gesture.pointerY;
    releaseGesture(event);

    if (gesture.mode === 'swipe') {
      if (
        photos.length > 1 &&
        Math.abs(dx) > 48 &&
        Math.abs(dx) > Math.abs(dy) * 1.3
      ) {
        if (dx < 0) {
          handleNext();
        } else {
          handlePrev();
        }
      } else if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && zoom === 1) {
        updateZoom(2);
      }
    }
  };

  const stageMaxHeight =
    photos.length > 1 ? 'calc(90vh - 7.25rem)' : 'calc(90vh - 3rem)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 select-none">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Tutup galeri"
        onClick={onClose}
        className="fixed inset-0 cursor-default border-0 bg-[#0A0A0A]/85 p-0"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Galeri foto ${vehicleName}`}
        className="relative z-10 inline-flex h-auto max-h-[90vh] w-auto min-w-[260px] max-w-[95vw] flex-col overflow-hidden rounded-none border border-[#3F3F46] bg-[#0A0A0A] text-white"
      >
        <div className="flex h-12 w-0 min-w-full shrink-0 items-center justify-between gap-2 border-b border-[#262626] bg-[#0A0A0A] px-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="shrink-0 rounded-none border border-[#3F3F46] bg-[#141414] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-white">
              {safeIndex + 1} / {photos.length}
            </span>
            <span className="hidden truncate font-mono text-xs font-semibold uppercase tracking-wider text-[#D4D4D8] md:inline">
              {vehicleName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => updateZoom(zoom - ZOOM_STEP)}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Perkecil"
              className="inline-flex h-7 w-7 items-center justify-center rounded-none border border-[#3F3F46] bg-[#141414] text-white transition-colors duration-150 hover:bg-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] disabled:opacity-40 motion-reduce:transition-none sm:h-8 sm:w-8"
            >
              <ZoomOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <span className="min-w-[42px] text-center font-mono text-[11px] font-semibold tabular-nums text-[#D4D4D8] sm:min-w-[46px] sm:text-xs">
              {Math.round(zoom * 100)}%
            </span>

            <button
              type="button"
              onClick={() => updateZoom(zoom + ZOOM_STEP)}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Perbesar"
              className="inline-flex h-7 w-7 items-center justify-center rounded-none border border-[#3F3F46] bg-[#141414] text-white transition-colors duration-150 hover:bg-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] disabled:opacity-40 motion-reduce:transition-none sm:h-8 sm:w-8"
            >
              <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <button
              type="button"
              onClick={resetZoom}
              disabled={zoom === 1 && offset.x === 0 && offset.y === 0}
              aria-label="Reset zoom"
              className="inline-flex h-7 items-center gap-1 rounded-none border border-[#3F3F46] bg-[#141414] px-2 font-mono text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] disabled:opacity-40 motion-reduce:transition-none sm:h-8 sm:px-2.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">100%</span>
            </button>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Tutup galeri"
              className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-none bg-[#EA580C] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none sm:ml-1.5 sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={stageRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={releaseGesture}
          onDoubleClick={() => updateZoom(zoom > 1 ? 1 : 2)}
          className={`relative flex items-center justify-center overflow-hidden bg-[#0A0A0A] touch-none ${
            zoom > 1
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'cursor-zoom-in'
          }`}
        >
          <img
            key={activePhoto.id}
            ref={(node) => {
              if (node && node.complete && node.naturalWidth > 0) {
                handleImageDimensionLoad(activePhoto.id, node);
              }
            }}
            src={activePhoto.url}
            alt={`${vehicleName} foto ${safeIndex + 1}`}
            draggable={false}
            onLoad={(event) =>
              handleImageDimensionLoad(activePhoto.id, event.currentTarget)
            }
            style={{
              ...(activeDim
                ? {
                    width: `min(95vw, calc(${stageMaxHeight} * ${activeDim.width} / ${activeDim.height}))`,
                  }
                : {}),
              maxHeight: stageMaxHeight,
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
            }}
            className={`animate-gallery-photo block h-auto w-auto max-w-[95vw] rounded-none object-contain ${
              isDragging
                ? 'transition-none'
                : 'transition-transform duration-150 ease-out motion-reduce:transition-none'
            }`}
          />

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handlePrev();
                }}
                aria-label="Foto sebelumnya"
                className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-none border border-[#3F3F46] bg-[#0A0A0A]/90 text-white transition-colors duration-150 hover:bg-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] motion-reduce:transition-none sm:left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleNext();
                }}
                aria-label="Foto berikutnya"
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-none border border-[#3F3F46] bg-[#0A0A0A]/90 text-white transition-colors duration-150 hover:bg-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] motion-reduce:transition-none sm:right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {photos.length > 1 && (
          <div className="flex h-[68px] w-0 min-w-full shrink-0 items-center border-t border-[#262626] bg-[#0A0A0A] px-3">
            <div className="w-full overflow-x-auto scrollbar-none">
              <div className="mx-auto flex w-max items-center gap-2 py-1">
                {photos.map((photo, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={photo.id}
                      ref={isActive ? activeThumbRef : undefined}
                      type="button"
                      onClick={() => onIndexChange(idx)}
                      aria-label={`Pilih foto ${idx + 1}`}
                      aria-pressed={isActive}
                      className={`aspect-[4/3] h-11 w-auto shrink-0 overflow-hidden rounded-none border-2 bg-[#141414] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] motion-reduce:transition-none sm:h-12 ${
                        isActive
                          ? 'border-[#EA580C] opacity-100'
                          : 'border-[#3F3F46] opacity-65 hover:border-white hover:opacity-100'
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt={`Thumbnail ${idx + 1}`}
                        draggable={false}
                        onLoad={(event) =>
                          handleImageDimensionLoad(photo.id, event.currentTarget)
                        }
                        className="h-full w-full rounded-none object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
