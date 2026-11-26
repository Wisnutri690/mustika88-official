import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  ArrowRight,
  Award,
  CarFront,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PublicVehicleCard } from '../../components/public/PublicVehicleCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { LoadingState } from '../../components/ui/LoadingState';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import { extractApiError } from '../../services/api';
import {
  listPublicMarketings,
  listPublicVehicles,
} from '../../services/public.service';
import type {
  PublicMarketingItem,
  PublicVehicleItem,
} from '../../types/public';

interface CategorySummary {
  name: string;
  count: number;
}

const OPERATING_DAY_ENTRIES: Array<{ key: string; label: string }> = [
  { key: 'monday', label: 'Senin' },
  { key: 'tuesday', label: 'Selasa' },
  { key: 'wednesday', label: 'Rabu' },
  { key: 'thursday', label: 'Kamis' },
  { key: 'friday', label: 'Jumat' },
  { key: 'saturday', label: 'Sabtu' },
  { key: 'sunday', label: 'Minggu' },
];

const SHOWROOM_ADVANTAGES = [
  {
    title: 'Inspeksi & Kurasi Menyeluruh',
    description:
      'Setiap unit melalui pemeriksaan kelayakan fisik, dokumen, dan spesifikasi secara transparan sebelum ditampilkan di katalog.',
    icon: ShieldCheck,
  },
  {
    title: 'Harga Katalog Jelas & Terbuka',
    description:
      'Informasi harga katalog dan status ketersediaan unit (Available / Booking) diperbarui secara langsung oleh tim showroom.',
    icon: Tag,
  },
  {
    title: 'Konsultasi Cepat via WhatsApp',
    description:
      'Terhubung langsung dengan tim marketing resmi untuk negosiasi harga, simulasi kebutuhan, hingga penjadwalan kunjungan.',
    icon: MessageCircle,
  },
  {
    title: 'Layanan Showroom Terpercaya',
    description:
      'Pilihan unit kendaraan pribadi hingga niaga dengan dukungan tim sales berpengalaman dan lokasi showroom yang jelas.',
    icon: Award,
  },
];

function isSafeHttpsEmbedUrl(value: string | null | undefined): value is string {
  if (!value) {
    return false;
  }
  return value.trim().startsWith('https://');
}

function isSafeHttpUrl(value: string | null | undefined): value is string {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'M8';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function HomePage() {
  const { settings, openWhatsappLead } = usePublicSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const [quickSearch, setQuickSearch] = useState('');

  const [featuredVehicles, setFeaturedVehicles] = useState<PublicVehicleItem[]>([]);
  const [isFeaturedFallback, setIsFeaturedFallback] = useState(false);
  const [catalogVehiclesForCategories, setCatalogVehiclesForCategories] =
    useState<PublicVehicleItem[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState<string | null>(null);

  const [marketings, setMarketings] = useState<PublicMarketingItem[]>([]);
  const [marketingsLoading, setMarketingsLoading] = useState(true);
  const [marketingsError, setMarketingsError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const loadHomepageData = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setVehiclesLoading(true);
    setVehiclesError(null);
    setMarketingsLoading(true);
    setMarketingsError(null);

    const [featuredRes, newestRes, marketingsRes] = await Promise.allSettled([
      listPublicVehicles({ featured: true, limit: 6 }),
      listPublicVehicles({ sort: 'newest', limit: 50 }),
      listPublicMarketings(),
    ]);

    if (requestId !== requestIdRef.current) {
      return;
    }

    if (featuredRes.status === 'fulfilled') {
      if (featuredRes.value.items.length > 0) {
        setFeaturedVehicles(featuredRes.value.items);
        setIsFeaturedFallback(false);
      } else if (newestRes.status === 'fulfilled') {
        setFeaturedVehicles(newestRes.value.items.slice(0, 6));
        setIsFeaturedFallback(true);
      } else {
        setFeaturedVehicles([]);
        setIsFeaturedFallback(false);
      }
      if (newestRes.status === 'fulfilled') {
        setCatalogVehiclesForCategories(newestRes.value.items);
      }
    } else if (newestRes.status === 'fulfilled') {
      setFeaturedVehicles(newestRes.value.items.slice(0, 6));
      setIsFeaturedFallback(true);
      setCatalogVehiclesForCategories(newestRes.value.items);
    } else {
      setFeaturedVehicles([]);
      setCatalogVehiclesForCategories([]);
      setVehiclesError(extractApiError(featuredRes.reason).message);
    }
    setVehiclesLoading(false);

    if (marketingsRes.status === 'fulfilled') {
      setMarketings(marketingsRes.value);
    } else {
      setMarketings([]);
      setMarketingsError(extractApiError(marketingsRes.reason).message);
    }
    setMarketingsLoading(false);
  }, []);

  useEffect(() => {
    void loadHomepageData();
  }, [loadHomepageData]);

  useEffect(() => {
    if (!location.hash) {
      return;
    }
    const targetId = location.hash.replace(/^#/, '');
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash, vehiclesLoading, marketingsLoading]);

  const categories = useMemo<CategorySummary[]>(() => {
    const counts = new Map<string, number>();
    for (const vehicle of catalogVehiclesForCategories) {
      const cat = vehicle.category?.trim();
      if (!cat) {
        continue;
      }
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [catalogVehiclesForCategories]);

  const handleQuickSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = quickSearch.trim();
    if (!trimmed) {
      navigate('/vehicles');
      return;
    }
    navigate(`/vehicles?search=${encodeURIComponent(trimmed)}`);
  };

  const heroTitle =
    settings.websiteConfig?.heroTitle?.trim() || settings.companyName;
  const heroSubtitle =
    settings.websiteConfig?.heroSubtitle?.trim() || settings.companyDescription;

  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-amber-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{settings.companyName} Official Showroom</span>
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                {heroTitle}
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                {heroSubtitle}
              </p>

              <form
                onSubmit={handleQuickSearchSubmit}
                className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center"
              >
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={quickSearch}
                    onChange={(event) => setQuickSearch(event.target.value)}
                    placeholder="Cari merek, model, atau nama kendaraan..."
                    aria-label="Cari kendaraan di katalog"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/90 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <span>Cari Unit</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  to="/vehicles"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-slate-500 hover:bg-slate-800"
                >
                  <CarFront className="h-4 w-4 text-amber-400" />
                  <span>Lihat Semua Katalog</span>
                </Link>

                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Konsultasi via WhatsApp</span>
                </button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                      Ringkasan Showroom
                    </div>
                    <div className="mt-1 text-lg font-bold text-white">
                      {settings.companyName}
                    </div>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                    <CarFront className="h-6 w-6" />
                  </div>
                </div>

                <ul className="mt-5 space-y-3.5 text-sm text-slate-300">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      Informasi unit lengkap dengan foto, video, dan spesifikasi
                      teknis terstruktur.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      Status ketersediaan transparan:{' '}
                      <strong className="text-white">Available</strong> &{' '}
                      <strong className="text-white">Booking</strong> selalu
                      terkini.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      {categories.length > 0
                        ? `Tersedia dalam ${categories.length} kategori unit siap dipilih sesuai kebutuhan.`
                        : 'Beragam pilihan unit kendaraan keluarga dan niaga siap konsultasi.'}
                    </span>
                  </li>
                </ul>

                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-800 pt-5 text-center">
                  <div className="rounded-2xl bg-slate-950/70 p-3.5">
                    <div className="text-xl font-extrabold text-amber-400">
                      {catalogVehiclesForCategories.length > 0
                        ? `${catalogVehiclesForCategories.length}+`
                        : 'Siap'}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                      Unit Katalog Aktif
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-950/70 p-3.5">
                    <div className="text-xl font-extrabold text-emerald-400">
                      {marketings.length > 0 ? marketings.length : 'Aktif'}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                      Marketing Siap Bantu
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Vehicles Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              {isFeaturedFallback ? 'Koleksi Terbaru' : 'Unit Pilihan'}
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {isFeaturedFallback
                ? 'Unit Terbaru di Showroom'
                : 'Unit Unggulan Showroom'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Pilihan unit kendaraan terkurasi yang siap Anda tinjau dan
              konsultasikan bersama tim kami.
            </p>
          </div>

          <Link
            to="/vehicles"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-100 sm:self-auto"
          >
            <span>Lihat Semua Unit</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8">
          {vehiclesLoading ? (
            <LoadingState
              message="Memuat daftar kendaraan showroom..."
              variant="card"
            />
          ) : vehiclesError ? (
            <ErrorAlert
              title="Gagal Memuat Katalog Unit"
              message={vehiclesError}
              onRetry={() => void loadHomepageData()}
            />
          ) : featuredVehicles.length === 0 ? (
            <EmptyState
              title="Belum Ada Unit Aktif Saat Ini"
              description="Koleksi kendaraan showroom sedang diperbarui. Hubungi tim marketing kami via WhatsApp untuk info stok terbaru."
              action={
                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Tanya Stok ke Marketing</span>
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredVehicles.map((vehicle) => (
                <PublicVehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  leadSource="WEBSITE_CATALOG"
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Dynamic Categories Section */}
      {categories.length > 0 && (
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  Kategori Kendaraan
                </span>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
                  Pilih Sesuai Kebutuhan Anda
                </h2>
              </div>
              <Link
                to="/vehicles"
                className="text-xs font-semibold text-amber-700 hover:text-amber-800"
              >
                Jelajahi filter lengkap →
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((category) => (
                <Link
                  key={category.name}
                  to={`/vehicles?category=${encodeURIComponent(category.name)}`}
                  className="group flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 transition-all hover:border-amber-400 hover:bg-amber-50/40"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900 group-hover:text-amber-800">
                      {category.name}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {category.count} unit tersedia
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-700" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Showroom Advantages */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Keunggulan Showroom
          </span>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Standar Layanan {settings.companyName}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Kami memastikan pengalaman mencari dan berkonsultasi unit kendaraan
            berlangsung jelas, nyaman, dan transparan.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SHOWROOM_ADVANTAGES.map((advantage) => {
            const Icon = advantage.icon;
            return (
              <div
                key={advantage.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-950">
                  {advantage.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {advantage.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Marketing Team Section */}
      <section
        id="tim-marketing"
        className="scroll-mt-20 border-y border-slate-200 bg-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Konsultan Resmi
              </span>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Tim Marketing Kami
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Pilih langsung konsultan marketing atau gunakan distribusi
                otomatis untuk respon tercepat.
              </p>
            </div>
          </div>

          <div className="mt-8">
            {marketingsLoading ? (
              <LoadingState
                message="Memuat daftar tim marketing..."
                variant="card"
              />
            ) : marketingsError ? (
              <ErrorAlert
                title="Gagal Memuat Tim Marketing"
                message={marketingsError}
                onRetry={() => void loadHomepageData()}
              />
            ) : marketings.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="Tim Marketing Belum Ditampilkan"
                description="Anda tetap dapat menghubungi WhatsApp resmi showroom kami untuk informasi unit."
                action={
                  <button
                    type="button"
                    onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Hubungi Showroom</span>
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {marketings.map((marketing) => {
                  const firstName = marketing.name.trim().split(/\s+/)[0] || 'Marketing';
                  return (
                    <article
                      key={marketing.id}
                      className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-xs"
                    >
                      <div className="flex items-center gap-3.5">
                        {marketing.photoUrl ? (
                          <img
                            src={marketing.photoUrl}
                            alt={marketing.name}
                            className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-sm font-bold text-amber-400">
                            {getInitials(marketing.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-950">
                            {marketing.name}
                          </h3>
                          <div className="mt-1">
                            <StatusBadge status={marketing.status} label="Siap Melayani" />
                          </div>
                        </div>
                      </div>

                      <p className="mt-4 flex-1 text-xs leading-relaxed text-slate-600">
                        {marketing.bio?.trim() ||
                          `Konsultan penjualan resmi ${settings.companyName} yang siap membantu pengecekan unit dan konsultasi kebutuhan Anda.`}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          openWhatsappLead({
                            preselectedMarketingId: marketing.id,
                            preselectedMarketingName: marketing.name,
                            leadSource: 'FLOATING_WA',
                          })
                        }
                        className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Chat dengan {firstName}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Showroom Location & Operating Hours Section */}
      <section
        id="lokasi-showroom"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Kunjungi Kami
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
              Lokasi & Jam Operasional
            </h2>

            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div className="min-w-0 text-sm leading-relaxed text-slate-700">
                <div className="font-semibold text-slate-950">
                  {settings.companyName}
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {settings.showroomAddress}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Clock className="h-4 w-4 text-amber-700" />
                <span>Jadwal Buka Showroom</span>
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                {OPERATING_DAY_ENTRIES.map((day) => {
                  const hours = settings.operatingHours?.[day.key];
                  return (
                    <div
                      key={day.key}
                      className="flex items-center justify-between gap-4 border-b border-slate-100 pb-1.5"
                    >
                      <dt className="font-medium text-slate-600">{day.label}</dt>
                      <dd className="font-semibold text-slate-900">
                        {hours || 'Hubungi Showroom'}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              {isSafeHttpUrl(settings.googleMapsUrl) && (
                <a
                  href={settings.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span>Buka Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Janji Kunjungan</span>
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs lg:col-span-7">
            {isSafeHttpsEmbedUrl(settings.googleMapsEmbedUrl) ? (
              <iframe
                title={`Peta Lokasi ${settings.companyName}`}
                src={settings.googleMapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full min-h-[320px] w-full border-0 lg:min-h-[420px]"
              />
            ) : (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-slate-100 p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                  <MapPin className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  Peta Lokasi Showroom
                </h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-600">
                  {settings.showroomAddress}
                </p>
                {isSafeHttpUrl(settings.googleMapsUrl) && (
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <span>Lihat Rute di Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
