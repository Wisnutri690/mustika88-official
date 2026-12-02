import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CarFront,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  PlayCircle,
  ZoomIn,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { BlueprintBackdrop } from '../../components/public/BlueprintBackdrop';
import { RevealOnScroll } from '../../components/public/RevealOnScroll';
import { VehicleLightboxModal } from '../../components/public/VehicleLightboxModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { LoadingState } from '../../components/ui/LoadingState';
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      <div className="bg-blueprint-grid py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <LoadingState
            message="Memuat informasi detail kendaraan..."
            variant="card"
          />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="bg-blueprint-grid py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <EmptyState
            icon={<CarFront className="h-6 w-6" />}
            title="Unit Kendaraan Tidak Ditemukan"
            description="Unit yang Anda cari mungkin sudah terjual, diarsipkan, atau tautan yang dibuka sudah tidak tersedia di katalog publik."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/vehicles"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1D4ED8]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kembali ke Katalog</span>
                </Link>
                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'WEBSITE_DETAIL' })}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Tanya Unit Serupa</span>
                </button>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  if (errorMessage || !vehicle) {
    return (
      <div className="bg-blueprint-grid py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <ErrorAlert
            title="Gagal Memuat Detail Kendaraan"
            message={errorMessage ?? 'Data unit gagal dimuat.'}
            onRetry={() => void fetchVehicle()}
          />
        </div>
      </div>
    );
  }

  const primaryUnitImageUrl =
    photoItems[0]?.url ?? vehicle.primaryImageUrl ?? null;
  const isSold = vehicle.status === 'SOLD';

  const handleOpenWhatsapp = () => {
    openWhatsappLead({
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      vehicleCatalogPrice: vehicle.catalogPrice,
      vehicleStatus: vehicle.status,
      vehicleImageUrl: primaryUnitImageUrl,
      leadSource: 'WEBSITE_DETAIL',
    });
  };

  const coreSpecs = [
    { label: 'Merek', value: vehicle.brand, numeric: false },
    { label: 'Model', value: vehicle.model, numeric: false },
    { label: 'Tahun', value: String(vehicle.year), numeric: true },
    { label: 'Kategori', value: vehicle.category, numeric: false },
    { label: 'Transmisi', value: vehicle.transmission || '-', numeric: false },
    { label: 'Bahan Bakar', value: vehicle.fuelType || '-', numeric: false },
    {
      label: 'Kilometer',
      value:
        vehicle.mileage !== null && vehicle.mileage !== undefined
          ? `${vehicle.mileage.toLocaleString('id-ID')} km`
          : '-',
      numeric: true,
    },
    { label: 'Warna', value: vehicle.color || '-', numeric: false },
    {
      label: 'Kapasitas Mesin',
      value: vehicle.engineCapacity || '-',
      numeric: true,
    },
  ];

  return (
    <div className="relative overflow-hidden bg-blueprint-grid pb-28 pt-8 sm:pb-16 sm:pt-10">
      <BlueprintBackdrop
        variant="hero"
        position="right"
        tag="MUSTIKA 88 // LEMBAR SPESIFIKASI"
        watermarkText="MUSTIKA 88"
      />
      <BlueprintBackdrop
        variant="heavy"
        position="left"
        tag="MUSTIKA 88 // CEK FISIK UNIT"
        watermarkText="HEAVY DUTY TRUCKS"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 border-b border-slate-900/10 pb-4 font-mono text-xs text-slate-500"
        >
          <Link to="/" className="hover:text-[#1E3A8A]">
            Beranda
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link to="/vehicles" className="hover:text-[#1E3A8A]">
            Katalog Unit
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-semibold text-[#0F172A]">
            {vehicle.name}
          </span>
        </nav>

        {isSold && (
          <div
            role="status"
            className="mb-6 flex flex-col gap-3 rounded-lg border border-slate-300 border-l-4 border-l-[#0F172A] bg-white px-4 py-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-sm bg-[#0F172A] px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-[0.16em] text-white">
                UNIT SUDAH TERJUAL
              </span>
              <p className="text-xs font-medium text-slate-600 sm:text-sm">
                Halaman ini ditampilkan sebagai portofolio unit yang telah laku di{' '}
                {settings.companyName}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenWhatsapp}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Tanya Unit Serupa via WhatsApp</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <RevealOnScroll
              initialVisible
              className="overflow-hidden rounded-xl border border-slate-900/15 bg-white shadow-sm transition-all duration-200 hover:shadow-md"
            >
              <div aria-hidden="true" className="flex h-1 w-full">
                <div className="w-[72%] bg-[#1E3A8A]" />
                <div className="w-[14%] bg-fleet-stripes" />
                <div className="w-[14%] bg-[#EA580C]" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 bg-[#F8FAFC] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveMediaTab('photos')}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
                      activeMediaTab === 'photos'
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                        : 'border-slate-900/15 bg-white text-[#334155] hover:border-[#1E3A8A]'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      Foto Unit ({photoItems.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveMediaTab('videos')}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
                      activeMediaTab === 'videos'
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                        : 'border-slate-900/15 bg-white text-[#334155] hover:border-[#1E3A8A]'
                    }`}
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      Video ({videoItems.length})
                    </span>
                  </button>
                </div>

                <Link
                  to="/vehicles"
                  className="inline-flex items-center gap-1 font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-[#1E3A8A]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Katalog</span>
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
                      className="group relative mx-auto block h-auto w-full cursor-zoom-in overflow-hidden rounded-lg border border-slate-900/10 bg-[#F8FAFC] p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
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
                        className={`animate-gallery-photo mx-auto block h-auto max-h-[75vh] w-full object-contain ${
                          isSold ? 'grayscale opacity-85' : ''
                        }`}
                      />
                      {isSold && (
                        <span className="pointer-events-none absolute left-3 top-3 rounded-sm border border-white/85 bg-[#0F172A]/90 px-3 py-1.5 font-display text-xs font-black uppercase tracking-[0.18em] text-white shadow-md sm:text-sm">
                          UNIT SUDAH TERJUAL
                        </span>
                      )}
                      <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#0F172A]/85 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-white opacity-90 shadow-sm transition-opacity duration-150 group-hover:opacity-100 motion-reduce:transition-none">
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span>Klik untuk perbesar</span>
                      </span>
                    </button>
                  ) : (
                    <div className="relative flex min-h-[240px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] p-6 text-slate-600">
                      {isSold && (
                        <span className="rounded-sm bg-[#0F172A] px-3 py-1 font-display text-xs font-black uppercase tracking-[0.18em] text-white">
                          UNIT SUDAH TERJUAL
                        </span>
                      )}
                      <CarFront className="h-12 w-12 text-slate-400" />
                      <span className="font-mono text-xs uppercase text-slate-600">
                        Foto unit belum tersedia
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
                            className={`aspect-[4/3] overflow-hidden rounded-lg border-2 bg-[#F1F5F9] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-1 motion-reduce:transition-none ${
                              selected
                                ? 'border-[#EA580C] ring-1 ring-[#EA580C]/40'
                                : 'border-slate-900/10 opacity-80 hover:border-[#1E3A8A] hover:opacity-100'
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
                              className={`h-full w-full object-cover ${
                                isSold ? 'grayscale opacity-75' : ''
                              }`}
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
                    <div className="flex aspect-video flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] p-6 text-center">
                      <PlayCircle className="h-10 w-10 text-slate-400" />
                      <p className="mt-2 text-sm font-bold text-[#0F172A]">
                        Belum Ada Video untuk Unit Ini
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Mau dengar suara mesin hidup atau lihat kolong sasis?
                        Chat marketing kami biar langsung dikirimkan videonya lewat WhatsApp.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="aspect-video overflow-hidden rounded-lg border border-slate-900/15 bg-[#0F172A]">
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
                            className="h-full w-full bg-black object-contain"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-slate-400">
                            URL video tidak valid.
                          </div>
                        )}
                      </div>

                      {videoItems.length > 1 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {videoItems.map((video, index) => (
                            <button
                              key={video.id}
                              type="button"
                              onClick={() => setSelectedVideoIndex(index)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs font-semibold ${
                                index === selectedVideoIndex
                                  ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                                  : 'border-slate-900/15 bg-white text-[#334155] hover:border-[#1E3A8A]'
                              }`}
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              <span>VIDEO #{index + 1}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </RevealOnScroll>

            <RevealOnScroll>
              <section className="overflow-hidden rounded-xl border border-slate-900/15 bg-white shadow-sm transition-all duration-200 hover:shadow-md">
                <div aria-hidden="true" className="flex h-1 w-full">
                  <div className="w-[72%] bg-[#1E3A8A]" />
                  <div className="w-[14%] bg-fleet-stripes" />
                  <div className="w-[14%] bg-[#EA580C]" />
                </div>
                <div className="border-b border-slate-900/10 bg-[#F8FAFC] px-5 py-4">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                    01 / SPEK MESIN &amp; KAROSERI
                  </div>
                  <h2 className="mt-1.5 text-[#0F172A]">
                    <span className="block font-sans text-base font-normal tracking-normal text-slate-600 sm:text-xl">
                      Rincian mesin, transmisi, &amp; bodi unit —
                    </span>
                    <span className="font-editorial mt-1 block text-3xl font-extrabold sm:text-5xl">
                      Spesifikasi{' '}
                      <span className="font-black text-[#1E3A8A]">Unit</span>
                    </span>
                  </h2>
                </div>

                <dl className="grid grid-cols-1 border-t border-slate-900/10 sm:grid-cols-2 lg:grid-cols-3">
                  {coreSpecs.map((spec) => (
                    <div
                      key={spec.label}
                      className="min-w-0 border-b border-r border-slate-900/10 p-4"
                    >
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        {spec.label}
                      </dt>
                      <dd
                        className={`mt-1 truncate text-sm font-semibold text-[#0F172A] ${
                          spec.numeric ? 'font-mono tabular-nums' : ''
                        }`}
                      >
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {specificationEntries.length > 0 && (
                  <div className="border-t border-slate-900/10 p-5">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                      Detail Spesifikasi Tambahan
                    </h3>
                    <dl className="mt-3 divide-y divide-slate-900/10 overflow-hidden rounded-lg border border-slate-900/10">
                      {specificationEntries.map(([key, value]) => (
                        <div
                          key={key}
                          className="flex items-center justify-between gap-4 bg-[#F8FAFC] px-3.5 py-2.5 text-xs odd:bg-white"
                        >
                          <dt className="font-medium text-slate-600">
                            {formatSpecLabel(key)}
                          </dt>
                          <dd className="text-right font-mono font-semibold tabular-nums text-[#0F172A]">
                            {formatSpecValue(value)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </section>
            </RevealOnScroll>

            <RevealOnScroll>
              <section className="overflow-hidden rounded-xl border border-slate-900/15 border-t-[3px] border-t-[#1E3A8A] bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md sm:p-6">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                  02 / KONDISI FISIK &amp; SURAT
                </div>
                <h2 className="mt-1.5 text-[#0F172A]">
                  <span className="block font-sans text-base font-normal tracking-normal text-slate-600 sm:text-xl">
                    Catatan mesin, sasis, &amp; kelengkapan pajak/KIR —
                  </span>
                  <span className="font-editorial mt-1 block text-3xl font-extrabold sm:text-5xl">
                    Kondisi{' '}
                    <span className="font-black text-[#EA580C]">Unit</span>
                  </span>
                </h2>
                {vehicle.description?.trim() ? (
                  <p className="mt-4 border-t border-slate-900/10 pt-4 whitespace-pre-line font-sans text-sm font-normal leading-relaxed text-slate-600">
                    {vehicle.description}
                  </p>
                ) : isSold ? (
                  <p className="mt-4 border-t border-slate-900/10 pt-4 font-sans text-sm font-normal leading-relaxed text-slate-600">
                    Unit {vehicle.name} telah terjual melalui garasi{' '}
                    {settings.companyName}. Sedang mencari unit truk dengan
                    spesifikasi atau karoseri serupa? Silakan hubungi tim
                    marketing kami untuk cek stok sejenis yang sedang ready.
                  </p>
                ) : (
                  <p className="mt-4 border-t border-slate-900/10 pt-4 font-sans text-sm font-normal leading-relaxed text-slate-600">
                    Unit {vehicle.name} posisi ready di garasi {settings.companyName}.
                    Silakan chat marketing kami buat tanya detail kondisi mesin,
                    sasis, pajak &amp; buku KIR, atau langsung janjian cek fisik
                    di lokasi.
                  </p>
                )}
              </section>
            </RevealOnScroll>
          </div>

          <div className="min-w-0 space-y-5 lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-slate-900/15 bg-white shadow-sm transition-all duration-200 hover:shadow-md lg:sticky lg:top-24">
              <div aria-hidden="true" className="flex h-1 w-full">
                <div className="w-[65%] bg-[#1E3A8A]" />
                <div className="w-[20%] bg-fleet-stripes" />
                <div className="w-[15%] bg-[#EA580C]" />
              </div>
              <RevealOnScroll initialVisible delayMs={80}>
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-900/10 pb-4">
                    <StatusBadge
                      status={vehicle.status}
                      label={isSold ? 'UNIT SUDAH TERJUAL' : undefined}
                      size="md"
                      rounded="md"
                    />
                    <StatusBadge
                      status={vehicle.condition}
                      label={vehicle.condition === 'NEW' ? 'Unit Baru' : 'Unit Bekas'}
                      size="md"
                      rounded="md"
                    />
                    {vehicle.isFeatured && !isSold && (
                      <span className="rounded-md bg-[#EA580C] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                        UNGGULAN
                      </span>
                    )}
                  </div>

                  <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.14em] tabular-nums text-[#1E3A8A]">
                    {vehicle.brand} / {vehicle.model} / {vehicle.year} /{' '}
                    {vehicle.category}
                  </p>
                  <h1 className="font-editorial mt-2 text-3xl font-black text-[#0F172A] sm:text-4xl">
                    {vehicle.name}
                  </h1>

                  <div
                    className={`mt-5 rounded-xl border border-l-4 p-4 ${
                      isSold
                        ? 'border-slate-200 border-l-slate-500 bg-slate-100/80'
                        : 'border-slate-900/10 border-l-[#EA580C] bg-[#F8FAFC]'
                    }`}
                  >
                    <div
                      className={`font-mono text-[10px] font-semibold uppercase tracking-[0.18em] ${
                        isSold ? 'text-slate-500' : 'text-[#1E3A8A]'
                      }`}
                    >
                      {isSold ? 'Harga Katalog Terakhir' : 'Harga Buka Showroom'}
                    </div>
                    <div
                      className={`mt-1 font-mono text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl ${
                        isSold
                          ? 'text-slate-500 line-through decoration-slate-400/70'
                          : 'text-[#0F172A]'
                      }`}
                    >
                      {formatRupiah(vehicle.catalogPrice)}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      {isSold
                        ? `Unit ini sudah terjual. Tanyakan ketersediaan stok truk sejenis ke marketing resmi ${settings.companyName}.`
                        : `Masih bisa nego langsung sambil cek kondisi mesin & surat bersama marketing resmi ${settings.companyName}.`}
                    </p>
                  </div>

                  {isSold && (
                    <div className="mt-4 rounded-xl border border-slate-300 border-l-4 border-l-[#0F172A] bg-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-700">
                      <strong className="font-bold uppercase tracking-wide text-[#0F172A]">
                        UNIT SUDAH TERJUAL
                      </strong>{' '}
                      — Butuh unit serupa ({vehicle.brand} {vehicle.model} /{' '}
                      {vehicle.category})? Klik tombol WhatsApp di bawah untuk
                      dibantu carikan stok sejenis yang siap jalan.
                    </div>
                  )}

                  {vehicle.status === 'BOOKING' && (
                    <div className="mt-4 rounded-xl border border-amber-300 border-l-4 border-l-amber-600 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950">
                      Unit ini berstatus <strong>BOOKING</strong> (sudah masuk
                      tanda jadi). Chat marketing kami buat info lanjutannya atau
                      dicarikan stok truk sejenis yang siap jalan.
                    </div>
                  )}

                  <div className="mt-5 space-y-2.5">
                    <button
                      type="button"
                      onClick={handleOpenWhatsapp}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span>
                        {isSold
                          ? 'Tanya Unit Serupa via WhatsApp'
                          : 'Tanya & Nego via WhatsApp'}
                      </span>
                    </button>

                    <Link
                      to="/vehicles"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#1E3A8A] bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] transition-colors hover:bg-[#1E3A8A] hover:text-white"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Lihat Pilihan Unit Lainnya</span>
                    </Link>
                  </div>

                  <div className="mt-6 border-t border-slate-900/10 pt-5">
                    <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                      Lokasi Showroom
                    </div>
                    <div className="mt-3 flex items-start gap-2.5 text-xs text-slate-600">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                      <div>
                        <div className="font-editorial text-sm font-bold text-[#0F172A]">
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
                            className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1E3A8A] hover:text-[#EA580C]"
                          >
                            <span>Buka Google Maps</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </RevealOnScroll>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-900/15 bg-white px-4 py-3 shadow-lg lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-editorial truncate text-xs font-bold text-slate-600">
              {vehicle.name}
            </div>
            {isSold ? (
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-slate-500">
                UNIT SUDAH TERJUAL
              </div>
            ) : (
              <div className="truncate font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {formatRupiah(vehicle.catalogPrice)}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleOpenWhatsapp}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#166534] sm:px-4 sm:text-xs"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>
              {isSold ? 'Tanya Unit Serupa via WhatsApp' : 'Tanya Unit'}
            </span>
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
