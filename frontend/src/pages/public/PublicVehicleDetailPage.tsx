import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CarFront,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  PlayCircle,
  RotateCcw,
  ZoomIn,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { VehicleAvailabilityBadge } from '../../components/public/VehicleAvailabilityBadge';
import { VehicleLightboxModal } from '../../components/public/VehicleLightboxModal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import { extractApiError } from '../../services/api';
import {
  extractSafeVideoEmbedUrl,
  getPublicVehicleByIdOrSlug,
} from '../../services/public.service';
import type { VehicleMediaItem } from '../../types/media';
import type { PublicVehicleItem } from '../../types/public';
import { formatRupiah } from '../../utils/formatRupiah';

function isSafeHttpUrl(value: string | null | undefined): value is string {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

function formatSpecLabel(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatSpecValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  if (typeof value === 'boolean') {
    return value ? 'Ya' : 'Tidak';
  }
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry)).join(', ');
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

export function PublicVehicleDetailPage() {
  const { idOrSlug = '' } = useParams<{ idOrSlug: string }>();
  const { settings, openWhatsappLead } = usePublicSettings();

  const [vehicle, setVehicle] = useState<PublicVehicleItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeMediaTab, setActiveMediaTab] = useState<'photos' | 'videos'>(
    'photos',
  );
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVideoIndex, setSelectedVideoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [photoDimensions, setPhotoDimensions] = useState<
    Record<string, { width: number; height: number }>
  >({});
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<string, boolean>>(
    {},
  );

  const requestIdRef = useRef(0);

  const handlePhotoDimensionLoad = useCallback(
    (photoId: string, imgElement: HTMLImageElement) => {
      const { naturalWidth, naturalHeight } = imgElement;
      if (!naturalWidth || !naturalHeight) {
        return;
      }
      setPhotoDimensions((prev) => {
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

  const fetchVehicle = useCallback(async () => {
    if (!idOrSlug.trim()) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    try {
      const detail = await getPublicVehicleByIdOrSlug(idOrSlug);
      if (requestId !== requestIdRef.current) {
        return;
      }
      setVehicle(detail);
      setSelectedImageIndex(0);
      setSelectedVideoIndex(0);
      setActiveMediaTab('photos');
      setPhotoDimensions({});
      setFailedPhotoIds({});
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      const parsed = extractApiError(error);
      setVehicle(null);
      if (parsed.status === 404 || parsed.code === 'VEHICLE_NOT_FOUND') {
        setNotFound(true);
      } else {
        setErrorMessage(parsed.message);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [idOrSlug]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    void fetchVehicle();
  }, [fetchVehicle]);

  const photoItems = useMemo<
    Array<{ id: string; url: string; isPrimary: boolean }>
  >(() => {
    if (!vehicle) {
      return [];
    }
    const images = (vehicle.media ?? [])
      .filter((item): item is VehicleMediaItem => item.type === 'IMAGE')
      .slice()
      .sort((a, b) => {
        if (a.isPrimary !== b.isPrimary) {
          return a.isPrimary ? -1 : 1;
        }
        return a.sortOrder - b.sortOrder;
      })
      .map((item) => ({
        id: item.id,
        url: item.url,
        isPrimary: item.isPrimary,
      }));

    if (images.length === 0 && vehicle.primaryImageUrl) {
      return [
        {
          id: 'primary-fallback',
          url: vehicle.primaryImageUrl,
          isPrimary: true,
        },
      ];
    }
    return images;
  }, [vehicle]);

  const videoItems = useMemo<VehicleMediaItem[]>(() => {
    if (!vehicle) {
      return [];
    }
    return (vehicle.media ?? [])
      .filter((item) => item.type === 'VIDEO')
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [vehicle]);

  const specificationEntries = useMemo(() => {
    if (!vehicle?.specifications || typeof vehicle.specifications !== 'object') {
      return [];
    }
    return Object.entries(vehicle.specifications).filter(
      ([, value]) => value !== null && value !== undefined && value !== '',
    );
  }, [vehicle]);

  const activePhoto = photoItems[selectedImageIndex] ?? photoItems[0] ?? null;
  const activePhotoDim = activePhoto
    ? photoDimensions[activePhoto.id]
    : undefined;
  const activePhotoFailed = activePhoto
    ? Boolean(failedPhotoIds[activePhoto.id])
    : false;
  const activeVideo = videoItems[selectedVideoIndex] ?? videoItems[0] ?? null;
  const activeVideoEmbedUrl = activeVideo
    ? extractSafeVideoEmbedUrl(activeVideo.url)
    : null;

  if (loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Memuat informasi detail kendaraan"
        className="min-h-full bg-white py-10 text-[#0A0A0A]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="h-5 w-56 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="aspect-[4/3] w-full animate-pulse rounded-none border border-[#D4D4D8] bg-[#F8F9FA] motion-reduce:animate-none" />
              <div className="h-64 w-full animate-pulse rounded-none border border-[#D4D4D8] bg-[#F8F9FA] motion-reduce:animate-none" />
            </div>
            <div className="lg:col-span-5">
              <div className="h-96 w-full animate-pulse rounded-none border border-[#D4D4D8] bg-[#F8F9FA] motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-full bg-white py-14 text-[#0A0A0A]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div
            role="status"
            className="flex flex-col items-center justify-center rounded-none border border-[#D4D4D8] border-t-[3px] border-t-[#1E3A8A] bg-[#F8F9FA] px-6 py-14 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-none border border-[#D4D4D8] bg-white text-[#52525B]">
              <CarFront className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-black uppercase text-[#0A0A0A]">
              UNIT KENDARAAN TIDAK DITEMUKAN
            </h1>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm">
              Unit yang Anda cari mungkin sudah terjual, diarsipkan, atau tautan
              yang dibuka sudah tidak tersedia di katalog publik.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/vehicles"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-none border border-[#1E3A8A] bg-[#1E3A8A] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#172E6E]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>KEMBALI KE KATALOG</span>
              </Link>
              <button
                type="button"
                onClick={() => openWhatsappLead({ leadSource: 'WEBSITE_DETAIL' })}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>TANYA UNIT SERUPA</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (errorMessage || !vehicle) {
    return (
      <div className="min-h-full bg-white py-14 text-[#0A0A0A]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-none border border-[#0A0A0A] bg-[#F8F9FA] p-6 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]"
                aria-hidden="true"
              />
              <div>
                <h1 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                  GAGAL MEMUAT DETAIL KENDARAAN
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                  {errorMessage ?? 'Data unit gagal dimuat.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void fetchVehicle()}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-none border border-[#0A0A0A] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] hover:bg-[#1E3A8A] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>MUAT ULANG</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const primaryUnitImageUrl =
    photoItems[0]?.url ?? vehicle.primaryImageUrl ?? null;
  const isSold = vehicle.status === 'SOLD';

  const coreSpecs = [
    { label: 'MEREK', value: vehicle.brand, numeric: false },
    { label: 'MODEL', value: vehicle.model, numeric: false },
    { label: 'TAHUN', value: String(vehicle.year), numeric: true },
    { label: 'KATEGORI', value: vehicle.category, numeric: false },
    { label: 'TRANSMISI', value: vehicle.transmission || '-', numeric: false },
    { label: 'BAHAN BAKAR', value: vehicle.fuelType || '-', numeric: false },
    {
      label: 'KILOMETER',
      value:
        vehicle.mileage !== null && vehicle.mileage !== undefined
          ? `${vehicle.mileage.toLocaleString('id-ID')} km`
          : '-',
      numeric: true,
    },
    { label: 'WARNA', value: vehicle.color || '-', numeric: false },
    {
      label: 'KAPASITAS MESIN',
      value: vehicle.engineCapacity || '-',
      numeric: true,
    },
  ];

  return (
    <div className="bg-white pb-28 pt-8 text-[#0A0A0A] sm:pb-16 sm:pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 border-b border-[#D4D4D8] pb-4 font-mono text-xs uppercase tracking-wider text-[#52525B]"
        >
          <Link
            to="/"
            className="transition-colors duration-150 hover:text-[#1E3A8A] motion-reduce:transition-none"
          >
            Beranda
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Link
            to="/vehicles"
            className="transition-colors duration-150 hover:text-[#1E3A8A] motion-reduce:transition-none"
          >
            Katalog Unit
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate font-bold text-[#0A0A0A]">
            {vehicle.name}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <section className="rounded-none border border-[#D4D4D8] border-t-[3px] border-t-[#1E3A8A] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4D4D8] bg-[#F8F9FA] px-4 sm:px-5">
                <div
                  role="tablist"
                  aria-label="Media unit"
                  className="flex items-center"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeMediaTab === 'photos'}
                    onClick={() => setActiveMediaTab('photos')}
                    className={`-mb-px inline-flex items-center gap-1.5 rounded-none border-r border-b-[3px] border-r-[#D4D4D8] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                      activeMediaTab === 'photos'
                        ? 'border-b-[#EA580C] bg-white text-[#0A0A0A]'
                        : 'border-b-transparent text-[#52525B] hover:bg-white hover:text-[#1E3A8A]'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      FOTO UNIT ({photoItems.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeMediaTab === 'videos'}
                    onClick={() => setActiveMediaTab('videos')}
                    className={`-mb-px inline-flex items-center gap-1.5 rounded-none border-r border-b-[3px] border-r-[#D4D4D8] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                      activeMediaTab === 'videos'
                        ? 'border-b-[#EA580C] bg-white text-[#0A0A0A]'
                        : 'border-b-transparent text-[#52525B] hover:bg-white hover:text-[#1E3A8A]'
                    }`}
                  >
                    <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      VIDEO ({videoItems.length})
                    </span>
                  </button>
                </div>

                <Link
                  to="/vehicles"
                  className="inline-flex items-center gap-1 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:text-[#EA580C]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>KATALOG</span>
                </Link>
              </div>

              {activeMediaTab === 'photos' ? (
                <div className="p-4 sm:p-5">
                  {activePhoto && !activePhotoFailed ? (
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label={`Perbesar foto ${vehicle.name}`}
                      style={
                        activePhotoDim
                          ? {
                              width: `min(100%, calc(75vh * ${activePhotoDim.width} / ${activePhotoDim.height}))`,
                            }
                          : undefined
                      }
                      className="group relative mx-auto block h-auto w-full cursor-zoom-in overflow-hidden rounded-none border border-[#D4D4D8] bg-[#F8F9FA] p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
                    >
                      <img
                        key={activePhoto.id}
                        ref={(node) => {
                          if (node && node.complete && node.naturalWidth > 0) {
                            handlePhotoDimensionLoad(activePhoto.id, node);
                          }
                        }}
                        src={activePhoto.url}
                        alt={`${vehicle.name} - foto ${selectedImageIndex + 1}`}
                        onLoad={(event) =>
                          handlePhotoDimensionLoad(
                            activePhoto.id,
                            event.currentTarget,
                          )
                        }
                        onError={() =>
                          setFailedPhotoIds((prev) => ({
                            ...prev,
                            [activePhoto.id]: true,
                          }))
                        }
                        className="animate-gallery-photo mx-auto block h-auto max-h-[75vh] w-full object-contain"
                      />
                      <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-none border border-[#0A0A0A] bg-[#0A0A0A]/90 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white transition-colors duration-150 group-hover:bg-[#EA580C] motion-reduce:transition-none">
                        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>PERBESAR</span>
                      </span>
                    </button>
                  ) : (
                    <div className="flex min-h-[240px] w-full flex-col items-center justify-center gap-2 rounded-none border border-dashed border-[#D4D4D8] bg-[#F8F9FA] p-6 text-[#52525B]">
                      <CarFront
                        className="h-12 w-12 text-[#A1A1AA]"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs uppercase tracking-wider text-[#52525B]">
                        FOTO UNIT BELUM TERSEDIA
                      </span>
                    </div>
                  )}

                  {photoItems.length > 1 && (
                    <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {photoItems.map((photo, index) => {
                        const selected = index === selectedImageIndex;
                        return (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() => setSelectedImageIndex(index)}
                            aria-label={`Lihat foto ${index + 1}`}
                            aria-pressed={selected}
                            className={`aspect-[4/3] overflow-hidden rounded-none border-2 bg-[#F8F9FA] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                              selected
                                ? 'border-[#EA580C]'
                                : 'border-[#D4D4D8] opacity-80 hover:border-[#1E3A8A] hover:opacity-100'
                            }`}
                          >
                            <img
                              src={photo.url}
                              alt={`${vehicle.name} foto ${index + 1}`}
                              onLoad={(event) =>
                                handlePhotoDimensionLoad(
                                  photo.id,
                                  event.currentTarget,
                                )
                              }
                              className="h-full w-full rounded-none object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 sm:p-5">
                  {videoItems.length === 0 ? (
                    <div className="flex aspect-video flex-col items-center justify-center rounded-none border border-dashed border-[#D4D4D8] bg-[#F8F9FA] p-6 text-center">
                      <PlayCircle
                        className="h-10 w-10 text-[#A1A1AA]"
                        aria-hidden="true"
                      />
                      <p className="mt-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                        BELUM ADA VIDEO UNTUK UNIT INI
                      </p>
                      <p className="mt-1 max-w-md text-xs text-[#52525B]">
                        Hubungi tim marketing kami melalui WhatsApp untuk
                        permintaan video suara mesin hidup dan cek kolong sasis.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="aspect-video overflow-hidden rounded-none border border-[#0A0A0A] bg-[#0A0A0A]">
                        {activeVideoEmbedUrl ? (
                          <iframe
                            title={`Video ${vehicle.name}`}
                            src={activeVideoEmbedUrl}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            loading="lazy"
                            className="h-full w-full border-0"
                          />
                        ) : activeVideo && isSafeHttpUrl(activeVideo.url) ? (
                          <video
                            key={activeVideo.id}
                            src={activeVideo.url}
                            controls
                            playsInline
                            preload="metadata"
                            className="h-full w-full bg-[#0A0A0A] object-contain"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center font-mono text-xs uppercase text-[#A1A1AA]">
                            URL VIDEO TIDAK VALID
                          </div>
                        )}
                      </div>

                      {videoItems.length > 1 && (
                        <div className="mt-3 flex flex-wrap border-t border-l border-[#D4D4D8]">
                          {videoItems.map((video, index) => (
                            <button
                              key={video.id}
                              type="button"
                              onClick={() => setSelectedVideoIndex(index)}
                              aria-pressed={index === selectedVideoIndex}
                              className={`inline-flex items-center gap-1.5 rounded-none border-r border-b border-[#D4D4D8] px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                                index === selectedVideoIndex
                                  ? 'border-b-[3px] border-b-[#EA580C] bg-[#1E3A8A] text-white'
                                  : 'bg-white text-[#0A0A0A] hover:bg-[#F8F9FA]'
                              }`}
                            >
                              <PlayCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>VIDEO #{index + 1}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-none border border-[#D4D4D8] border-t-[3px] border-t-[#1E3A8A] bg-white">
              <div className="border-b border-[#D4D4D8] bg-[#F8F9FA] px-5 py-4">
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A]">
                  DATA TEKNIS KENDARAAN
                </div>
                <h2 className="mt-1 font-display text-2xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-3xl">
                  SPESIFIKASI UNIT
                </h2>
              </div>

              <dl className="grid grid-cols-1 border-l border-transparent sm:grid-cols-2 lg:grid-cols-3">
                {coreSpecs.map((spec) => (
                  <div
                    key={spec.label}
                    className="min-w-0 border-r border-b border-[#E5E7EB] p-4"
                  >
                    <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#52525B]">
                      {spec.label}
                    </dt>
                    <dd
                      className={`mt-1 truncate text-sm font-bold text-[#0A0A0A] ${
                        spec.numeric ? 'font-mono tabular-nums' : ''
                      }`}
                    >
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {specificationEntries.length > 0 && (
                <div className="p-5">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A]">
                    SPESIFIKASI TAMBAHAN
                  </h3>
                  <dl className="mt-3 divide-y divide-[#E5E7EB] rounded-none border border-[#D4D4D8]">
                    {specificationEntries.map(([key, value]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-4 bg-[#F8F9FA] px-3.5 py-2.5 text-xs odd:bg-white"
                      >
                        <dt className="font-medium text-[#52525B]">
                          {formatSpecLabel(key)}
                        </dt>
                        <dd className="text-right font-mono font-bold tabular-nums text-[#0A0A0A]">
                          {formatSpecValue(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </section>

            <section className="rounded-none border border-[#D4D4D8] border-t-[3px] border-t-[#0A0A0A] bg-white p-5 sm:p-6">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A]">
                CATATAN INSPEKSI &amp; SURAT
              </div>
              <h2 className="mt-1 font-display text-2xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-3xl">
                KONDISI FISIK UNIT
              </h2>
              {vehicle.description?.trim() ? (
                <p className="mt-4 border-t border-[#E5E7EB] pt-4 whitespace-pre-line text-sm leading-relaxed text-[#0A0A0A]">
                  {vehicle.description}
                </p>
              ) : (
                <p className="mt-4 border-t border-[#E5E7EB] pt-4 text-sm leading-relaxed text-[#52525B]">
                  Unit {vehicle.name} tersedia di garasi {settings.companyName}.
                  Hubungi tim marketing untuk detail pengecekan mesin, sasis,
                  pajak &amp; buku uji KIR, atau jadwalkan inspeksi langsung di
                  lokasi.
                </p>
              )}
            </section>
          </div>

          <div className="min-w-0 space-y-5 lg:col-span-5">
            <div className="rounded-none border border-[#D4D4D8] border-t-[3px] border-t-[#1E3A8A] bg-white lg:sticky lg:top-20">
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] pb-4">
                  <VehicleAvailabilityBadge
                    status={vehicle.status}
                    size="md"
                  />
                  <StatusBadge
                    status={vehicle.condition}
                    label={
                      vehicle.condition === 'NEW' ? 'UNIT BARU' : 'UNIT BEKAS'
                    }
                    tone="swiss"
                    size="md"
                    rounded="none"
                  />
                  {vehicle.isFeatured && !isSold && (
                    <span className="rounded-none border border-[#0A0A0A] bg-[#0A0A0A] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-white">
                      SOROTAN
                    </span>
                  )}
                </div>

                <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.12em] tabular-nums text-[#1E3A8A]">
                  {vehicle.brand} / {vehicle.model} / {vehicle.year} /{' '}
                  {vehicle.category}
                </p>
                <h1 className="font-editorial mt-2 text-3xl font-black uppercase leading-tight text-[#0A0A0A] sm:text-4xl">
                  {vehicle.name}
                </h1>

                <div className="mt-5 rounded-none border border-[#D4D4D8] border-l-[3px] border-l-[#EA580C] bg-[#F8F9FA] p-4">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#52525B]">
                    {isSold ? 'HARGA TERAKHIR KATALOG' : 'HARGA PENAWARAN KATALOG'}
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums tracking-tight text-[#0A0A0A] sm:text-3xl">
                    {formatRupiah(vehicle.catalogPrice)}
                  </div>
                  <p className="mt-1.5 text-xs text-[#52525B]">
                    Terbuka untuk negosiasi harga setelah pengecekan fisik mesin
                    dan dokumen bersama marketing resmi {settings.companyName}.
                  </p>
                </div>

                {vehicle.status === 'BOOKING' && (
                  <div className="mt-4 rounded-none border border-[#EA580C] border-l-[3px] bg-[#FFF7ED] px-4 py-3 text-xs leading-relaxed text-[#0A0A0A]">
                    Unit ini berstatus <strong>BOOKED</strong> (dalam proses
                    tanda jadi). Hubungi marketing kami untuk konfirmasi status
                    terbaru atau rekomendasi unit sejenis.
                  </div>
                )}

                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsappLead({
                        vehicleId: vehicle.id,
                        vehicleName: vehicle.name,
                        vehicleCatalogPrice: vehicle.catalogPrice,
                        vehicleStatus: vehicle.status,
                        vehicleImageUrl: primaryUnitImageUrl,
                        leadSource: 'WEBSITE_DETAIL',
                      })
                    }
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2 motion-reduce:transition-none"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>TANYA &amp; NEGO VIA WHATSAPP</span>
                  </button>

                  <Link
                    to="/vehicles"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-none border border-[#1E3A8A] bg-[#1E3A8A] px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2 motion-reduce:transition-none"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>LIHAT KATALOG UNIT LAIN</span>
                  </Link>
                </div>

                <div className="mt-6 border-t border-[#E5E7EB] pt-5">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A]">
                    LOKASI GARASI SHOWROOM
                  </div>
                  <div className="mt-3 flex items-start gap-2.5 text-xs text-[#52525B]">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="font-editorial text-sm font-bold uppercase text-[#0A0A0A]">
                        {settings.companyName}
                      </div>
                      <p className="mt-0.5 leading-relaxed">
                        {settings.showroomAddress}
                      </p>
                      {isSafeHttpUrl(settings.googleMapsUrl) && (
                        <a
                          href={settings.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A] hover:text-[#EA580C]"
                        >
                          <span>BUKA GOOGLE MAPS</span>
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#0A0A0A] bg-white px-4 py-3 lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-editorial truncate text-xs font-bold uppercase text-[#52525B]">
              {vehicle.name}
            </div>
            <div className="truncate font-mono text-sm font-bold tabular-nums text-[#0A0A0A]">
              {formatRupiah(vehicle.catalogPrice)}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              openWhatsappLead({
                vehicleId: vehicle.id,
                vehicleName: vehicle.name,
                vehicleCatalogPrice: vehicle.catalogPrice,
                vehicleStatus: vehicle.status,
                vehicleImageUrl: primaryUnitImageUrl,
                leadSource: 'WEBSITE_DETAIL',
              })
            }
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>TANYA UNIT</span>
          </button>
        </div>
      </div>

      <VehicleLightboxModal
        isOpen={lightboxOpen}
        photos={photoItems}
        currentIndex={selectedImageIndex}
        vehicleName={vehicle.name}
        photoDimensions={photoDimensions}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setSelectedImageIndex}
      />
    </div>
  );
}
