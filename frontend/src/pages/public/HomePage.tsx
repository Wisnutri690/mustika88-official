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
  CarFront,
  CheckSquare,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Search,
  Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BlueprintBackdrop,
  FleetStripeDivider,
  HeroTruckBackdrop,
} from '../../components/public/BlueprintBackdrop';
import { PublicVehicleCard } from '../../components/public/PublicVehicleCard';
import { RevealOnScroll } from '../../components/public/RevealOnScroll';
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

const SHOWROOM_STANDARDS = [
  {
    code: '01',
    title: 'Inspeksi Mesin, Sasis & Surat',
    description:
      'Setiap unit truk dan kendaraan operasional melewati pengecekan kabin, gardan, kelistrikan, serta keabsahan dokumen (BPKB, STNK, KIR).',
  },
  {
    code: '02',
    title: 'Harga Katalog Transparan',
    description:
      'Nominal harga katalog dan status ketersediaan unit (Available / Booking) diperbarui langsung oleh tim showroom.',
  },
  {
    code: '03',
    title: 'Koordinasi Resmi via WhatsApp',
    description:
      'Setiap permintaan konsultasi tercatat dengan kode referensi dan terhubung langsung ke konsultan marketing resmi showroom.',
  },
  {
    code: '04',
    title: 'Siap Kunjungan & Uji Unit',
    description:
      'Pembeli dapat menjadwalkan survei unit, cek riwayat pemakaian, serta membahas opsi pembelian di lokasi showroom resmi.',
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
    <div>
      {/* 1. Light-Dominant Commercial Truck Hero with Real Photography Backdrop */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <HeroTruckBackdrop />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pb-20 lg:pt-16">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Editorial Headline & Search */}
            <RevealOnScroll initialVisible className="min-w-0 lg:col-span-7">
              <div className="border-l-4 border-[#EA580C] pl-3">
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                  {settings.companyName} — Official Fleet Catalog
                </div>
              </div>

              <h1 className="mt-4 font-display text-4xl font-bold uppercase leading-[1.03] tracking-tight text-[#0F172A] sm:text-5xl lg:text-[54px]">
                {heroTitle}
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#334155] sm:text-base">
                {heroSubtitle}
              </p>

              <form
                onSubmit={handleQuickSearchSubmit}
                className="mt-6 flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white/95 p-1.5 shadow-sm transition-shadow duration-200 focus-within:shadow-md sm:flex-row sm:items-center"
              >
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={quickSearch}
                    onChange={(event) => setQuickSearch(event.target.value)}
                    placeholder="Cari merek truk, model, tahun, atau nama unit..."
                    aria-label="Cari kendaraan di katalog"
                    className="w-full rounded-lg border-0 bg-transparent py-2.5 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#C2410C]"
                >
                  <span>Cari Unit</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  to="/vehicles"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
                >
                  <CarFront className="h-4 w-4" />
                  <span>Lihat Semua Katalog</span>
                </Link>

                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Konsultasi WhatsApp</span>
                </button>
              </div>
            </RevealOnScroll>

            {/* Structured Showroom Inventory Spec Ledger */}
            <RevealOnScroll
              initialVisible
              delayMs={90}
              className="min-w-0 lg:col-span-5"
            >
              <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white/95 shadow-sm transition-all duration-200 hover:shadow-md">
                <div aria-hidden="true" className="flex h-1.5 w-full">
                  <div className="w-[65%] bg-[#EA580C]" />
                  <div className="w-[20%] bg-fleet-stripes" />
                  <div className="w-[15%] bg-[#1E3A8A]" />
                </div>
                <div className="flex items-center justify-between border-b border-slate-200/80 bg-[#1E3A8A] px-5 py-3.5 text-white">
                  <div>
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-200">
                      Lembar Ringkasan Showroom
                    </div>
                    <div className="font-display text-lg font-bold uppercase tracking-wide">
                      {settings.companyName}
                    </div>
                  </div>
                  <CarFront className="h-6 w-6 text-white/90" />
                </div>

                <ul className="divide-y divide-slate-200/80 px-5 text-xs leading-relaxed text-[#334155]">
                  <li className="flex items-start gap-2.5 py-3">
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                    <span>
                      Dokumentasi foto, video, kapasitas mesin, dan kelengkapan
                      spesifikasi unit tersaji terstruktur.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 py-3">
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                    <span>
                      Status stok diperbarui langsung oleh admin showroom:{' '}
                      <strong className="font-semibold text-[#0F172A]">
                        AVAILABLE
                      </strong>{' '}
                      &amp;{' '}
                      <strong className="font-semibold text-[#0F172A]">
                        BOOKING
                      </strong>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 py-3">
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                    <span>
                      {categories.length > 0
                        ? `Mencakup ${categories.length} kategori unit kendaraan siap ditinjau langsung.`
                        : 'Melayani konsultasi pengadaan armada usaha maupun unit operasional.'}
                    </span>
                  </li>
                </ul>

                <div className="grid grid-cols-2 divide-x divide-slate-200/80 border-t border-slate-200/80 bg-[#F8FAFC]">
                  <div className="p-4">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Unit Katalog Aktif
                    </div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1E3A8A]">
                      {catalogVehiclesForCategories.length > 0
                        ? `${catalogVehiclesForCategories.length}+`
                        : 'Siap'}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Marketing Resmi
                    </div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#EA580C]">
                      {marketings.length > 0 ? marketings.length : 'Aktif'}
                    </div>
                  </div>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      <FleetStripeDivider />

      {/* 2. Featured / Newest Vehicles with Cargo Fleet Backdrop */}
      <section className="relative overflow-hidden bg-blueprint-grid py-14 sm:py-20">
        <BlueprintBackdrop
          variant="cargo"
          position="right"
          tag="MUSTIKA 88 // INVENTORI PILIHAN"
          watermarkText="MUSTIKA 88"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                  {isFeaturedFallback ? 'Stok Terbaru' : 'Unit Unggulan'}
                </div>
                <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight text-[#0F172A] sm:text-4xl">
                  {isFeaturedFallback
                    ? 'Unit Terbaru di Showroom'
                    : 'Unit Pilihan Showroom'}
                </h2>
                <p className="mt-1 text-sm text-[#334155]">
                  Daftar kendaraan komersial dan operasional yang siap dikonsultasikan
                  bersama tim kami.
                </p>
              </div>

              <Link
                to="/vehicles"
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-[#1E3A8A] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] shadow-sm transition-colors hover:bg-[#1E3A8A] hover:text-white sm:self-auto"
              >
                <span>Lihat Semua Unit</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80} className="mt-8">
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
                description="Koleksi kendaraan showroom sedang diperbarui. Hubungi tim marketing kami via WhatsApp untuk informasi stok terkini."
                action={
                  <button
                    type="button"
                    onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Tanya Stok ke Marketing</span>
                  </button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {featuredVehicles.length > 1 && (
                  <div className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 md:hidden">
                    <span>Geser untuk unit lainnya</span>
                    <span className="text-[#EA580C]">Geser &rarr;</span>
                  </div>
                )}
                <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 scrollbar-none md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:pb-0 lg:grid-cols-3">
                  {featuredVehicles.map((vehicle) => (
                    <div
                      key={vehicle.id}
                      className="flex w-[84vw] max-w-[330px] shrink-0 snap-start flex-col md:w-auto md:max-w-none md:shrink [&>*]:w-full [&>*]:flex-1"
                    >
                      <PublicVehicleCard
                        vehicle={vehicle}
                        leadSource="WEBSITE_CATALOG"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </RevealOnScroll>
        </div>
      </section>

      {/* 3. Dynamic Categories Border-Grid */}
      {categories.length > 0 && (
        <>
          <FleetStripeDivider />
          <section className="relative overflow-hidden bg-blueprint-grid-white py-14 sm:py-16">
            <BlueprintBackdrop
              variant="heavy"
              position="left"
              tag="MUSTIKA 88 // KATEGORI UNIT"
              watermarkText="COMMERCIAL FLEET"
            />

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <RevealOnScroll>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                      Klasifikasi Armada
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-[#0F172A] sm:text-3xl">
                      Jelajahi Berdasarkan Kategori
                    </h2>
                  </div>
                  <Link
                    to="/vehicles"
                    className="font-mono text-xs font-semibold uppercase tracking-wider text-[#EA580C] hover:text-[#C2410C]"
                  >
                    Buka Filter Lengkap →
                  </Link>
                </div>
              </RevealOnScroll>

              <RevealOnScroll
                delayMs={80}
                className="mt-7 overflow-hidden rounded-xl border border-slate-200/80 border-t-[3px] border-t-[#1E3A8A] bg-white/95 shadow-sm"
              >
                <div className="grid grid-cols-2 divide-x divide-y divide-slate-200/80 sm:grid-cols-3 lg:grid-cols-4">
                  {categories.map((category, index) => (
                    <Link
                      key={category.name}
                      to={`/vehicles?category=${encodeURIComponent(category.name)}`}
                      className="group flex min-w-0 items-center justify-between gap-3 p-4 transition-colors hover:bg-[#F8FAFC]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] font-semibold tabular-nums text-[#EA580C]">
                          {String(index + 1).padStart(2, '0')}
                        </div>
                        <div className="mt-1 truncate font-display text-lg font-bold uppercase tracking-tight text-[#0F172A] group-hover:text-[#1E3A8A]">
                          {category.name}
                        </div>
                        <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                          {category.count} unit aktif
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1E3A8A]" />
                    </Link>
                  ))}
                </div>
              </RevealOnScroll>
            </div>
          </section>
        </>
      )}

      <FleetStripeDivider />

      {/* 4. Operational Showroom Standards (Numbered Horizontal Ledger Grid) */}
      <section className="relative overflow-hidden bg-blueprint-grid py-14 sm:py-20">
        <BlueprintBackdrop
          variant="hero"
          position="left"
          tag="MUSTIKA 88 // PROSEDUR SHOWROOM"
          watermarkText="MUSTIKA 88"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="max-w-2xl">
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
              Standar Layanan
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight text-[#0F172A] sm:text-4xl">
              Prosedur &amp; Transparansi {settings.companyName}
            </h2>
            <p className="mt-1.5 text-sm text-[#334155]">
              Informasi unit yang jelas untuk membantu pengambilan keputusan pengadaan
              armada usaha maupun kendaraan operasional Anda.
            </p>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80} className="mt-8">
            <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 md:hidden">
              <span>Geser untuk standar lainnya</span>
              <span className="text-[#EA580C]">Geser &rarr;</span>
            </div>
            <div className="md:overflow-hidden md:rounded-xl md:border md:border-slate-200/80 md:bg-white/95 md:shadow-sm">
              <div aria-hidden="true" className="hidden h-1 w-full md:flex">
                <div className="w-[70%] bg-[#1E3A8A]" />
                <div className="w-[15%] bg-fleet-stripes" />
                <div className="w-[15%] bg-[#EA580C]" />
              </div>
              <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 scrollbar-none md:grid md:grid-cols-2 md:gap-0 md:divide-x md:divide-slate-200/80 md:overflow-visible md:pb-0 lg:grid-cols-4">
                {SHOWROOM_STANDARDS.map((item) => (
                  <div
                    key={item.code}
                    className="flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col rounded-xl border border-slate-200/80 border-t-[3px] border-t-[#1E3A8A] bg-white/95 p-5 shadow-sm md:w-auto md:max-w-none md:shrink md:rounded-none md:border-0 md:border-t-0 md:border-b md:border-slate-200/80 md:bg-transparent md:shadow-none lg:border-b-0"
                  >
                    <div className="font-mono text-xs font-semibold tabular-nums tracking-widest text-[#EA580C]">
                      [{item.code}]
                    </div>
                    <h3 className="mt-3 font-display text-xl font-bold uppercase leading-snug tracking-tight text-[#1E3A8A]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#334155]">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      <FleetStripeDivider />

      {/* 5. Official Marketing Team Section */}
      <section
        id="tim-marketing"
        className="relative scroll-mt-20 overflow-hidden bg-blueprint-grid-white py-14 sm:py-20"
      >
        <BlueprintBackdrop
          variant="cargo"
          position="right"
          tag="MUSTIKA 88 // TIM MARKETING"
          watermarkText="COMMERCIAL FLEET"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                  Konsultan Penjualan Resmi
                </div>
                <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight text-[#0F172A] sm:text-4xl">
                  Tim Marketing Showroom
                </h2>
                <p className="mt-1 text-sm text-[#334155]">
                  Pilih langsung konsultan yang ingin Anda hubungi atau gunakan mode
                  Hubungi Cepat di form WhatsApp.
                </p>
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80} className="mt-8">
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
                    className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Hubungi Showroom</span>
                  </button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {marketings.length > 1 && (
                  <div className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 md:hidden">
                    <span>Geser untuk konsultan lainnya</span>
                    <span className="text-[#EA580C]">Geser &rarr;</span>
                  </div>
                )}
                <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 scrollbar-none md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:pb-0 lg:grid-cols-4">
                  {marketings.map((marketing) => {
                    const firstName =
                      marketing.name.trim().split(/\s+/)[0] || 'Marketing';
                    return (
                      <article
                        key={marketing.id}
                        className="flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1E3A8A]/70 hover:shadow-md md:w-auto md:max-w-none md:shrink"
                      >
                        <div aria-hidden="true" className="flex h-1 w-full shrink-0">
                          <div className="w-3/4 bg-[#1E3A8A]" />
                          <div className="w-1/4 bg-[#EA580C]" />
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <div className="flex items-center gap-3.5 border-b border-slate-200/80 pb-4">
                            {marketing.photoUrl ? (
                              <img
                                src={marketing.photoUrl}
                                alt={marketing.name}
                                className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] font-display text-base font-bold text-white">
                                {getInitials(marketing.name)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <h3 className="truncate font-display text-lg font-bold uppercase tracking-tight text-[#0F172A]">
                                {marketing.name}
                              </h3>
                              <div className="mt-1">
                                <StatusBadge
                                  status={marketing.status}
                                  label="Aktif Melayani"
                                  rounded="md"
                                />
                              </div>
                            </div>
                          </div>

                          <p className="mt-4 flex-1 text-xs leading-relaxed text-[#334155]">
                            {marketing.bio?.trim() ||
                              `Konsultan penjualan resmi ${settings.companyName} yang siap membantu pengecekan kondisi unit dan penawaran resmi showroom.`}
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
                            className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
                          >
                            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>Chat dengan {firstName}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </RevealOnScroll>
        </div>
      </section>

      <FleetStripeDivider />

      {/* 6. Showroom Location & Schedule Section */}
      <section
        id="lokasi-showroom"
        className="relative scroll-mt-20 overflow-hidden bg-blueprint-grid py-14 sm:py-20"
      >
        <BlueprintBackdrop
          variant="heavy"
          position="right"
          tag="MUSTIKA 88 // LOKASI DEALER"
          watermarkText="MUSTIKA 88"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <RevealOnScroll className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:shadow-md lg:col-span-5">
              <div aria-hidden="true" className="flex h-1.5 w-full">
                <div className="w-[70%] bg-[#1E3A8A]" />
                <div className="w-[15%] bg-fleet-stripes" />
                <div className="w-[15%] bg-[#EA580C]" />
              </div>
              <div className="p-6 sm:p-8">
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                  Kunjungi Showroom
                </div>
                <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight text-[#0F172A]">
                  Lokasi &amp; Jam Operasional
                </h2>

                <div className="mt-5 flex items-start gap-3 rounded-lg border border-slate-200 border-l-4 border-l-[#EA580C] bg-[#F8FAFC] p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A8A]" />
                  <div className="min-w-0 text-sm leading-relaxed text-[#334155]">
                    <div className="font-display text-base font-bold uppercase tracking-tight text-[#0F172A]">
                      {settings.companyName}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {settings.showroomAddress}
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
                    <Clock className="h-4 w-4 text-[#EA580C]" />
                    <span>Jadwal Buka Showroom</span>
                  </div>
                  <dl className="mt-3 divide-y divide-slate-200 border-y border-slate-200 text-xs">
                    {OPERATING_DAY_ENTRIES.map((day) => {
                      const hours = settings.operatingHours?.[day.key];
                      return (
                        <div
                          key={day.key}
                          className="flex items-center justify-between gap-4 py-2"
                        >
                          <dt className="font-medium text-slate-600">
                            {day.label}
                          </dt>
                          <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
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
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#1E3A8A] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] transition-colors hover:bg-[#1E3A8A] hover:text-white"
                    >
                      <span>Buka Google Maps</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Janji Kunjungan</span>
                  </button>
                </div>
              </div>
            </RevealOnScroll>

            <RevealOnScroll
              delayMs={90}
              className="overflow-hidden rounded-xl border border-slate-200/80 border-t-4 border-t-[#1E3A8A] bg-white shadow-sm transition-all duration-200 hover:shadow-md lg:col-span-7"
            >
              {isSafeHttpsEmbedUrl(settings.googleMapsEmbedUrl) ? (
                <iframe
                  title={`Peta Lokasi ${settings.companyName}`}
                  src={settings.googleMapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full min-h-[320px] w-full border-0 lg:min-h-[440px]"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-[#F8FAFC] p-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#1E3A8A] bg-white text-[#1E3A8A]">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold uppercase tracking-tight text-[#0F172A]">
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
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1D4ED8]"
                    >
                      <span>Lihat Rute Google Maps</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </RevealOnScroll>
          </div>
        </div>
      </section>
    </div>
  );
}
