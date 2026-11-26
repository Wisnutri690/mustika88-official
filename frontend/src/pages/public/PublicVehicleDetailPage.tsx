import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CarFront,
  ChevronRight,
  ExternalLink,
  Fuel,
  Gauge,
  Image as ImageIcon,
  Layers,
  MapPin,
  MessageCircle,
  Palette,
  PlayCircle,
  Settings2,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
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

  const requestIdRef = useRef(0);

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

  const photoItems = useMemo<Array<{ id: string; url: string; isPrimary: boolean }>>(
    () => {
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
    },
    [vehicle],
  );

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
  const activeVideo = videoItems[selectedVideoIndex] ?? videoItems[0] ?? null;
  const activeVideoEmbedUrl = activeVideo
    ? extractSafeVideoEmbedUrl(activeVideo.url)
    : null;

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingState
          message="Memuat informasi detail kendaraan..."
          variant="card"
        />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={<CarFront className="h-6 w-6" />}
          title="Unit Kendaraan Tidak Ditemukan"
          description="Unit yang Anda cari mungkin sudah terjual, diarsipkan, atau tautan yang dibuka sudah tidak tersedia di katalog publik."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/vehicles"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Katalog</span>
              </Link>
              <button
                type="button"
                onClick={() => openWhatsappLead({ leadSource: 'WEBSITE_DETAIL' })}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Tanya Unit Serupa</span>
              </button>
            </div>
          }
        />
      </div>
    );
  }

  if (errorMessage || !vehicle) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorAlert
          title="Gagal Memuat Detail Kendaraan"
          message={errorMessage ?? 'Data unit gagal dimuat.'}
          onRetry={() => void fetchVehicle()}
        />
      </div>
    );
  }

  const coreSpecs = [
    { label: 'Merek', value: vehicle.brand, icon: Layers },
    { label: 'Model', value: vehicle.model, icon: CarFront },
    { label: 'Tahun', value: String(vehicle.year), icon: Calendar },
    { label: 'Kategori', value: vehicle.category, icon: Sparkles },
    {
      label: 'Transmisi',
      value: vehicle.transmission || '-',
      icon: Settings2,
    },
    { label: 'Bahan Bakar', value: vehicle.fuelType || '-', icon: Fuel },
    {
      label: 'Kilometer',
      value:
        vehicle.mileage !== null && vehicle.mileage !== undefined
          ? `${vehicle.mileage.toLocaleString('id-ID')} km`
          : '-',
      icon: Gauge,
    },
    { label: 'Warna', value: vehicle.color || '-', icon: Palette },
    {
      label: 'Kapasitas Mesin',
      value: vehicle.engineCapacity || '-',
      icon: Wrench,
    },
  ];

  return (
    <div className="bg-slate-50 pb-24 pt-6 sm:pb-14 sm:pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
        >
          <Link to="/" className="hover:text-slate-900">
            Beranda
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link to="/vehicles" className="hover:text-slate-900">
            Katalog Unit
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-semibold text-slate-900">
            {vehicle.name}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Media Gallery + Description + Specs */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
              {/* Media Tab Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveMediaTab('photos')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                      activeMediaTab === 'photos'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Foto Unit ({photoItems.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveMediaTab('videos')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                      activeMediaTab === 'videos'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    <span>Video ({videoItems.length})</span>
                  </button>
                </div>

                <Link
                  to="/vehicles"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Katalog</span>
                </Link>
              </div>

              {/* Active Viewer */}
              {activeMediaTab === 'photos' ? (
                <div className="p-4 sm:p-5">
                  <div className="overflow-hidden rounded-2xl bg-slate-100 aspect-[16/10]">
                    {activePhoto ? (
                      <img
                        src={activePhoto.url}
                        alt={vehicle.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
                        <CarFront className="h-12 w-12" />
                        <span className="text-xs font-medium text-slate-500">
                          Foto unit belum tersedia
                        </span>
                      </div>
                    )}
                  </div>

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
                            className={`overflow-hidden rounded-xl border-2 aspect-[4/3] transition-all ${
                              selected
                                ? 'border-amber-600 ring-2 ring-amber-500/20'
                                : 'border-transparent opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={photo.url}
                              alt={`${vehicle.name} foto ${index + 1}`}
                              className="h-full w-full object-cover"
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
                    <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                      <PlayCircle className="h-10 w-10 text-slate-400" />
                      <p className="mt-2 text-sm font-semibold text-slate-700">
                        Belum Ada Video Unit
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Anda dapat meminta video walkaround unit langsung melalui
                        WhatsApp tim marketing kami.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="overflow-hidden rounded-2xl bg-slate-950 aspect-video">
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
                          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-white">
                            <PlayCircle className="h-10 w-10 text-amber-400" />
                            <p className="mt-3 text-xs text-slate-300">
                              Tautan video eksternal tersedia untuk diputar di tab
                              baru.
                            </p>
                            <a
                              href={activeVideo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                            >
                              <span>Putar Video Unit</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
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
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                                index === selectedVideoIndex
                                  ? 'border-amber-600 bg-amber-50 text-amber-800'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              <span>Video #{index + 1}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Core Technical Specifications */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <h2 className="text-base font-extrabold text-slate-950">
                Spesifikasi Utama
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {coreSpecs.map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div
                      key={spec.label}
                      className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-slate-500">
                          {spec.label}
                        </div>
                        <div className="mt-0.5 truncate text-xs font-bold text-slate-900">
                          {spec.value}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {specificationEntries.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Detail Spesifikasi Tambahan
                  </h3>
                  <dl className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {specificationEntries.map(([key, value]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                      >
                        <dt className="font-medium text-slate-600">
                          {formatSpecLabel(key)}
                        </dt>
                        <dd className="text-right font-semibold text-slate-900">
                          {formatSpecValue(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </section>

            {/* Unit Description */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <h2 className="text-base font-extrabold text-slate-950">
                Deskripsi Kendaraan
              </h2>
              {vehicle.description?.trim() ? (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {vehicle.description}
                </p>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Unit {vehicle.name} siap ditinjau langsung di showroom{' '}
                  {settings.companyName}. Hubungi tim marketing kami untuk informasi
                  kelengkapan surat, riwayat unit, dan penawaran terbaik.
                </p>
              )}
            </section>
          </div>

          {/* Right Column: Price Summary & Consultation Card */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:sticky lg:top-24">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={vehicle.status} size="md" />
                <StatusBadge
                  status={vehicle.condition}
                  label={vehicle.condition === 'NEW' ? 'Unit Baru' : 'Unit Bekas'}
                  size="md"
                />
                {vehicle.isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                    Unggulan
                  </span>
                )}
              </div>

              <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-slate-950">
                {vehicle.name}
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {vehicle.brand} • {vehicle.model} • Tahun {vehicle.year} •{' '}
                {vehicle.category}
              </p>

              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                  Harga Katalog Showroom
                </div>
                <div className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                  {formatRupiah(vehicle.catalogPrice)}
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Harga final dapat dikonsultasikan langsung bersama tim marketing
                  resmi {settings.companyName}.
                </p>
              </div>

              {vehicle.status === 'BOOKING' && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                  Unit ini berstatus <strong>BOOKING</strong>. Anda tetap dapat
                  menghubungi tim marketing kami untuk informasi status antrean atau
                  rekomendasi unit serupa yang siap transaksi.
                </div>
              )}

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    openWhatsappLead({
                      vehicleId: vehicle.id,
                      vehicleName: vehicle.name,
                      vehicleCatalogPrice: vehicle.catalogPrice,
                      vehicleStatus: vehicle.status,
                      vehicleImageUrl:
                        photoItems[0]?.url ?? vehicle.primaryImageUrl ?? null,
                      leadSource: 'WEBSITE_DETAIL',
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>Konsultasi Unit via WhatsApp</span>
                </button>

                <Link
                  to="/vehicles"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Lihat Pilihan Unit Lainnya</span>
                </Link>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Informasi Lokasi Showroom
                </div>
                <div className="mt-3 flex items-start gap-2.5 text-xs text-slate-600">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div>
                    <div className="font-semibold text-slate-900">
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
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-800"
                      >
                        <span>Buka Google Maps</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Unit CTA */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-[11px] font-medium text-slate-500">
              {vehicle.name}
            </div>
            <div className="truncate text-sm font-extrabold text-slate-950">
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
                vehicleImageUrl:
                  photoItems[0]?.url ?? vehicle.primaryImageUrl ?? null,
                leadSource: 'WEBSITE_DETAIL',
              })
            }
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Tanya Unit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
