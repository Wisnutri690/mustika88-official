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
    title: 'Mesin Kering & Chasis Lurus',
    description:
      'Tiap unit dicek kompresi mesin (nggak ngobos), persneling halus, gardan aman, dan sasis utuh bebas sambungan atau keropos.',
  },
  {
    code: '02',
    title: 'Surat & Buku KIR Jelas',
    description:
      'BPKB, STNK, faktur, nomor rangka, nomor mesin, sampai buku uji KIR dipastikan akur dan siap balik nama maupun langsung jalan.',
  },
  {
    code: '03',
    title: 'Harga Buka Jelas, Nego Enak',
    description:
      'Harga di katalog terbuka apa adanya beserta status unit (Available / Booking). Cocok unitnya, silakan nego langsung sampai jadi.',
  },
  {
    code: '04',
    title: 'Bebas Bawa Mekanik Sendiri',
    description:
      'Silakan datang bawa mekanik kepercayaan Anda buat cek kolong sasis, dengar suara mesin, tes hidrolik dump, dan tes jalan di lokasi.',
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

function parseHeroHeadline(
  heroTitle: string,
  companyName: string,
): { brandPrefix: string; brandHighlight: string; continuation: string } {
  const title = heroTitle.trim();
  const brand = companyName.trim() || 'Mustika 88';
  const normalizedBrandPattern = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const brandAtStartRegex = new RegExp(
    `^(mustika\\s*88|${normalizedBrandPattern})\\b([\\s\\-–—:/|•]*)(.*)$`,
    'i',
  );

  let brandLine = brand;
  let continuation = title;

  const startMatch = title.match(brandAtStartRegex);
  if (startMatch) {
    brandLine = startMatch[1].trim();
    const trailing = startMatch[3].trim();
    continuation = trailing || 'Showroom Truk & Mobil Angkutan';
  } else if (title.toLowerCase() === brand.toLowerCase() || /^mustika\s*88$/i.test(title)) {
    brandLine = title;
    continuation = 'Showroom Truk & Mobil Angkutan';
  } else if (!title) {
    brandLine = brand;
    continuation = 'Showroom Truk & Mobil Angkutan';
  }

  const numberAccentMatch = brandLine.match(/^(.*?)\s+(\d+)$/);
  if (numberAccentMatch) {
    return {
      brandPrefix: numberAccentMatch[1],
      brandHighlight: numberAccentMatch[2],
      continuation,
    };
  }

  return {
    brandPrefix: '',
    brandHighlight: brandLine,
    continuation,
  };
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
      listPublicVehicles({ featured: true, status: 'AVAILABLE', limit: 6 }),
      listPublicVehicles({ sort: 'newest', limit: 50 }),
      listPublicMarketings(),
    ]);

    if (requestId !== requestIdRef.current) {
      return;
    }

    if (featuredRes.status === 'fulfilled') {
      const readyFeatured = featuredRes.value.items.filter(
        (item) => item.status === 'AVAILABLE',
      );
      if (readyFeatured.length > 0) {
        setFeaturedVehicles(readyFeatured);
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

  const readyVehicleCount = useMemo(
    () =>
      catalogVehiclesForCategories.filter((v) => v.status === 'AVAILABLE')
        .length,
    [catalogVehiclesForCategories],
  );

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
  const heroHeadline = parseHeroHeadline(heroTitle, settings.companyName);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-slate-900/15 bg-white">
        <HeroTruckBackdrop />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-14 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pb-20 lg:pt-16">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <RevealOnScroll initialVisible className="min-w-0 lg:col-span-7">
              <div className="border-b border-slate-900/15 pb-3 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                00 / STOK TRUK SIAP KERJA
              </div>

              <h1 className="mt-5 max-w-full text-[#0F172A]">
                <span className="block break-words font-display text-[3.25rem] font-black leading-[0.92] tracking-[-0.03em] sm:text-7xl lg:text-[5.5rem]">
                  {heroHeadline.brandPrefix ? (
                    <>
                      <span className="text-[#0F172A]">
                        {heroHeadline.brandPrefix}{' '}
                      </span>
                      <span className="text-[#1E3A8A]">
                        {heroHeadline.brandHighlight}
                      </span>
                    </>
                  ) : (
                    <span className="text-[#0F172A]">
                      {heroHeadline.brandHighlight}
                    </span>
                  )}
                </span>
                <span className="mt-2.5 block font-sans text-xl font-medium leading-tight tracking-normal text-[#334155] sm:mt-3 sm:text-3xl lg:text-4xl">
                  {heroHeadline.continuation}
                </span>
              </h1>

              <p className="mt-4 max-w-xl font-sans text-sm font-normal leading-relaxed text-slate-600 sm:mt-5 sm:text-base">
                {heroSubtitle}
              </p>

              <form
                onSubmit={handleQuickSearchSubmit}
                className="mt-6 flex flex-col gap-2 rounded-xl border border-slate-900/15 bg-white/95 p-1.5 shadow-sm transition-shadow duration-200 focus-within:border-[#1E3A8A] focus-within:shadow-md sm:flex-row sm:items-center"
              >
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={quickSearch}
                    onChange={(event) => setQuickSearch(event.target.value)}
                    placeholder="Cari merek truk, Canter, Dutro, Dump, Box, atau tahun..."
                    aria-label="Cari unit truk di katalog"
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
                  <span>Lihat Semua Stok</span>
                </Link>

                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Chat Marketing WA</span>
                </button>
              </div>
            </RevealOnScroll>

            <RevealOnScroll
              initialVisible
              delayMs={90}
              className="min-w-0 lg:col-span-5"
            >
              <div className="overflow-hidden rounded-xl border border-slate-900/15 bg-white/95 shadow-sm transition-all duration-200 hover:shadow-md">
                <div aria-hidden="true" className="flex h-1 w-full">
                  <div className="w-[65%] bg-[#EA580C]" />
                  <div className="w-[20%] bg-fleet-stripes" />
                  <div className="w-[15%] bg-[#1E3A8A]" />
                </div>
                <div className="flex items-center justify-between border-b border-slate-900/10 bg-[#1E3A8A] px-5 py-4 text-white">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-200">
                      Cek Kondisi di Garasi
                    </div>
                    <div className="font-editorial truncate text-lg font-extrabold text-white">
                      {settings.companyName}
                    </div>
                  </div>
                  <CarFront className="h-6 w-6 shrink-0 text-white/90" />
                </div>

                <ul className="divide-y divide-slate-900/10 px-5 text-xs leading-relaxed text-[#334155]">
                  <li className="flex items-start gap-2.5 py-3">
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                    <span>
                      Foto detail berbagai sisi, video mesin hidup, cc mesin,
                      dan ukuran bak/karoseri tertera jelas di tiap unit.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 py-3">
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                    <span>
                      Status stok selalu diupdate dari garasi showroom:{' '}
                      <strong className="font-semibold text-[#0F172A]">
                        AVAILABLE
                      </strong>{' '}
                      (ready),{' '}
                      <strong className="font-semibold text-[#0F172A]">
                        BOOKING
                      </strong>
                      , &amp; arsip{' '}
                      <strong className="font-semibold text-[#0F172A]">
                        TERJUAL
                      </strong>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 py-3">
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                    <span>
                      {categories.length > 0
                        ? `Ada ${categories.length} jenis truk dan mobil angkutan yang siap dicek langsung di lokasi.`
                        : 'Melayani pembelian satuan maupun borongan truk bak, box, dump, engkel, sampai tronton siap jalan.'}
                    </span>
                  </li>
                </ul>

                <div className="grid grid-cols-2 divide-x divide-slate-900/10 border-t border-slate-900/10 bg-[#F8FAFC]">
                  <div className="p-4">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Stok Unit Ready
                    </div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1E3A8A]">
                      {readyVehicleCount > 0 ? `${readyVehicleCount}+` : 'Siap'}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Marketing Siaga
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

      <section className="relative overflow-hidden bg-blueprint-grid py-14 sm:py-20">
        <BlueprintBackdrop
          variant="cargo"
          position="right"
          tag="MUSTIKA 88 // 01 INVENTORI"
          watermarkText="MUSTIKA 88"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="grid grid-cols-1 gap-5 border-b border-slate-900/15 pb-6 lg:grid-cols-12 lg:items-end">
              <div className="min-w-0 lg:col-span-7">
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                  01 / {isFeaturedFallback ? 'UNIT BARU MASUK' : 'STOK PILIHAN GARASI'}
                </div>
                <h2 className="mt-2 text-[#0F172A]">
                  <span className="block font-sans text-base font-normal tracking-normal text-slate-600 sm:text-xl">
                    {isFeaturedFallback
                      ? 'Unit truk yang baru masuk garasi —'
                      : 'Unit pilihan kondisi siap langsung narik —'}
                  </span>
                  <span className="mt-1 block font-display text-3xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-5xl">
                    {isFeaturedFallback ? (
                      <>
                        Stok{' '}
                        <span className="font-black text-[#1E3A8A]">Terbaru</span>
                      </>
                    ) : (
                      <>
                        Unit{' '}
                        <span className="font-black text-[#EA580C]">Pilihan</span>
                      </>
                    )}
                  </span>
                </h2>
              </div>

              <div className="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end lg:text-right">
                <p className="max-w-md font-sans text-sm font-normal leading-relaxed text-slate-600">
                  Mesin sehat, chasis lurus, kaki-kaki aman, dan surat lengkap.
                  Pilih unitnya lalu tanya detailnya langsung ke marketing kami.
                </p>
                <Link
                  to="/vehicles"
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#1E3A8A] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] shadow-sm transition-colors hover:bg-[#1E3A8A] hover:text-white"
                >
                  <span>Lihat Semua Stok</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80} className="mt-8">
            {vehiclesLoading ? (
              <LoadingState
                message="Memuat daftar stok truk..."
                variant="card"
              />
            ) : vehiclesError ? (
              <ErrorAlert
                title="Gagal Memuat Stok Unit"
                message={vehiclesError}
                onRetry={() => void loadHomepageData()}
              />
            ) : featuredVehicles.length === 0 ? (
              <EmptyState
                title="Stok Unit Sedang Diupdate"
                description="Unit yang baru masuk sedang dicek mesin, sasis, dan kelengkapan suratnya di garasi. Langsung chat marketing kami buat info stok yang ready hari ini."
                action={
                  <button
                    type="button"
                    onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Tanya Stok Ready</span>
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

      {categories.length > 0 && (
        <>
          <FleetStripeDivider />
          <section className="relative overflow-hidden bg-blueprint-grid-white py-14 sm:py-16">
            <BlueprintBackdrop
              variant="heavy"
              position="left"
              tag="MUSTIKA 88 // 02 TIPE UNIT"
              watermarkText="HEAVY DUTY TRUCKS"
            />

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <RevealOnScroll>
                <div className="grid grid-cols-1 gap-5 border-b border-slate-900/15 pb-6 lg:grid-cols-12 lg:items-end">
                  <div className="min-w-0 lg:col-span-7">
                    <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                      02 / TIPE BAK &amp; UNIT
                    </div>
                    <h2 className="mt-2 text-[#0F172A]">
                      <span className="block font-sans text-base font-normal tracking-normal text-slate-600 sm:text-xl">
                        Cari truk sesuai jenis muatan dan jalur kerja —
                      </span>
                      <span className="mt-1 block font-display text-3xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-5xl">
                        Kategori{' '}
                        <span className="font-black text-[#1E3A8A]">Unit</span>
                      </span>
                    </h2>
                  </div>

                  <div className="flex flex-col items-start gap-2 lg:col-span-5 lg:items-end lg:text-right">
                    <p className="max-w-md font-sans text-sm font-normal text-slate-600">
                      Mulai dari pickup, engkel, double (CDD), box, wingbox, dump truck, sampai tronton.
                    </p>
                    <Link
                      to="/vehicles"
                      className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#EA580C] hover:text-[#C2410C]"
                    >
                      Buka Filter Lengkap →
                    </Link>
                  </div>
                </div>
              </RevealOnScroll>

              <RevealOnScroll
                delayMs={80}
                className="mt-7 overflow-hidden rounded-xl border border-slate-900/15 border-t-[3px] border-t-[#1E3A8A] bg-white/95 shadow-sm"
              >
                <div className="grid grid-cols-2 divide-x divide-y divide-slate-900/10 sm:grid-cols-3 lg:grid-cols-4">
                  {categories.map((category, index) => (
                    <Link
                      key={category.name}
                      to={`/vehicles?category=${encodeURIComponent(category.name)}`}
                      className="group flex min-w-0 items-center justify-between gap-3 p-4 transition-colors hover:bg-[#F8FAFC] sm:p-5"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] font-semibold tabular-nums text-[#EA580C]">
                          {String(index + 1).padStart(2, '0')}
                        </div>
                        <div className="font-editorial mt-1 truncate text-lg font-extrabold text-[#0F172A] group-hover:text-[#1E3A8A]">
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

      <section className="relative overflow-hidden bg-blueprint-grid py-14 sm:py-20">
        <BlueprintBackdrop
          variant="hero"
          position="left"
          tag="MUSTIKA 88 // 03 CEK FISIK & SURAT"
          watermarkText="MUSTIKA 88"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="grid grid-cols-1 gap-5 border-b border-slate-900/15 pb-6 lg:grid-cols-12 lg:items-end">
              <div className="min-w-0 lg:col-span-7">
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                  03 / STANDAR CEK UNIT
                </div>
                <h2 className="mt-2 text-[#0F172A]">
                  <span className="block font-sans text-base font-normal tracking-normal text-slate-600 sm:text-xl">
                    Kenapa banyak pembeli ambil unit di {settings.companyName} —
                  </span>
                  <span className="mt-1 block font-display text-3xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-5xl">
                    Cek Fisik{' '}
                    <span className="font-black text-[#1E3A8A]">&amp; Surat</span>
                  </span>
                </h2>
              </div>

              <div className="lg:col-span-5 lg:text-right">
                <p className="max-w-md font-sans text-sm font-normal leading-relaxed text-slate-600 lg:ml-auto">
                  Beli truk nggak pakai kucing dalam karung—kondisi mesin, kolong
                  sasis, sampai keaslian surat-surat bisa Anda cek sendiri di
                  lokasi.
                </p>
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80} className="mt-8">
            <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 md:hidden">
              <span>Geser untuk standar lainnya</span>
              <span className="text-[#EA580C]">Geser &rarr;</span>
            </div>
            <div className="md:overflow-hidden md:rounded-xl md:border md:border-slate-900/15 md:bg-white/95 md:shadow-sm">
              <div aria-hidden="true" className="hidden h-1 w-full md:flex">
                <div className="w-[70%] bg-[#1E3A8A]" />
                <div className="w-[15%] bg-fleet-stripes" />
                <div className="w-[15%] bg-[#EA580C]" />
              </div>
              <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 scrollbar-none md:grid md:grid-cols-2 md:gap-0 md:divide-x md:divide-slate-900/10 md:overflow-visible md:pb-0 lg:grid-cols-4">
                {SHOWROOM_STANDARDS.map((item) => (
                  <div
                    key={item.code}
                    className="flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col rounded-xl border border-slate-900/15 border-t-[3px] border-t-[#1E3A8A] bg-white/95 p-5 shadow-sm md:w-auto md:max-w-none md:shrink md:rounded-none md:border-0 md:border-t-0 md:border-b md:border-slate-900/10 md:bg-transparent md:shadow-none lg:border-b-0"
                  >
                    <div className="font-mono text-xs font-semibold tabular-nums tracking-[0.18em] text-[#EA580C]">
                      [{item.code}]
                    </div>
                    <h3 className="font-editorial mt-3 text-xl font-extrabold text-[#1E3A8A]">
                      {item.title}
                    </h3>
                    <p className="mt-2 font-sans text-xs font-normal leading-relaxed text-slate-600">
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

      <section
        id="tim-marketing"
        className="relative scroll-mt-20 overflow-hidden bg-blueprint-grid-white py-14 sm:py-20"
      >
        <BlueprintBackdrop
          variant="cargo"
          position="right"
          tag="MUSTIKA 88 // 04 TIM MARKETING"
          watermarkText="HEAVY DUTY TRUCKS"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="grid grid-cols-1 gap-5 border-b border-slate-900/15 pb-6 lg:grid-cols-12 lg:items-end">
              <div className="min-w-0 lg:col-span-7">
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                  04 / TIM MARKETING
                </div>
                <h2 className="mt-2 text-[#0F172A]">
                  <span className="block font-sans text-base font-normal tracking-normal text-slate-600 sm:text-xl">
                    Tanya kondisi unit, minta video mesin, atau nego harga sama —
                  </span>
                  <span className="mt-1 block font-display text-3xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-5xl">
                    Marketing{' '}
                    <span className="font-black text-[#EA580C]">Showroom</span>
                  </span>
                </h2>
              </div>

              <div className="flex flex-col items-start gap-3 lg:col-span-5 lg:items-end lg:text-right">
                <p className="max-w-md font-sans text-sm font-normal leading-relaxed text-slate-600">
                  Pilih langsung marketing langganan Anda di bawah ini, atau klik
                  Chat Cepat biar langsung disambungkan ke marketing yang sedang standby.
                </p>
                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#166534]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Chat Cepat WA</span>
                </button>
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
                        className="flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-slate-900/15 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1E3A8A]/70 hover:shadow-md md:w-auto md:max-w-none md:shrink"
                      >
                        <div aria-hidden="true" className="flex h-1 w-full shrink-0">
                          <div className="w-3/4 bg-[#1E3A8A]" />
                          <div className="w-1/4 bg-[#EA580C]" />
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <div className="flex items-center gap-3.5 border-b border-slate-900/10 pb-4">
                            {marketing.photoUrl ? (
                              <img
                                src={marketing.photoUrl}
                                alt={marketing.name}
                                className="h-24 w-24 shrink-0 rounded-lg border border-slate-900/15 object-cover object-top sm:h-28 sm:w-28"
                              />
                            ) : (
                              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] font-display text-2xl sm:h-28 sm:w-28 font-extrabold text-white">
                                {getInitials(marketing.name)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <h3 className="font-editorial truncate text-lg font-extrabold text-[#0F172A]">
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

                          <p className="mt-4 flex-1 font-sans text-xs font-normal leading-relaxed text-slate-600">
                            {marketing.bio?.trim() ||
                              `Marketing resmi ${settings.companyName}—siap bantu kirim video cek mesin, info pajak/KIR, dan hitung harga net di tempat.`}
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

      <section
        id="lokasi-showroom"
        className="relative scroll-mt-20 overflow-hidden bg-blueprint-grid py-14 sm:py-20"
      >
        <BlueprintBackdrop
          variant="heavy"
          position="right"
          tag="MUSTIKA 88 // 05 LOKASI"
          watermarkText="MUSTIKA 88"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mb-8 grid grid-cols-1 gap-5 border-b border-slate-900/15 pb-6 lg:grid-cols-12 lg:items-end">
              <div className="min-w-0 lg:col-span-7">
                <div className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                  05 / LOKASI GARASI &amp; SHOWROOM
                </div>
                <h2 className="mt-2 text-[#0F172A]">
                  <span className="block font-sans text-base font-normal tracking-normal text-slate-600 sm:text-xl">
                    Cek kolong sasis, hidupkan mesin, &amp; tes jalan langsung di —
                  </span>
                  <span className="mt-1 block font-display text-3xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-5xl">
                    Showroom{' '}
                    <span className="font-black text-[#1E3A8A]">Kami</span>
                  </span>
                </h2>
              </div>

              <div className="lg:col-span-5 lg:text-right">
                <p className="max-w-md font-sans text-sm font-normal leading-relaxed text-slate-600 lg:ml-auto">
                  Mampir langsung ke garasi showroom sesuai jam buka di bawah ini.
                  Boleh kabari dulu lewat WhatsApp biar unitnya kami siapkan.
                </p>
              </div>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <RevealOnScroll className="overflow-hidden rounded-xl border border-slate-900/15 bg-white shadow-sm transition-all duration-200 hover:shadow-md lg:col-span-5">
              <div aria-hidden="true" className="flex h-1 w-full">
                <div className="w-[70%] bg-[#1E3A8A]" />
                <div className="w-[15%] bg-fleet-stripes" />
                <div className="w-[15%] bg-[#EA580C]" />
              </div>
              <div className="p-6 sm:p-8">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1E3A8A]">
                  Alamat &amp; Operasional
                </div>
                <h3 className="font-editorial mt-1.5 text-2xl font-bold text-[#0F172A]">
                  Lokasi &amp; Jadwal Buka
                </h3>

                <div className="mt-5 flex items-start gap-3 rounded-xl border border-slate-900/10 border-l-4 border-l-[#EA580C] bg-[#F8FAFC] p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A8A]" />
                  <div className="min-w-0 text-sm leading-relaxed text-[#334155]">
                    <div className="font-editorial text-base font-bold text-[#0F172A]">
                      {settings.companyName}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {settings.showroomAddress}
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1E3A8A]">
                    <Clock className="h-4 w-4 text-[#EA580C]" />
                    <span>Jadwal Buka Showroom</span>
                  </div>
                  <dl className="mt-3 divide-y divide-slate-900/10 border-y border-slate-900/15 text-xs">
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
              className="overflow-hidden rounded-xl border border-slate-900/15 border-t-4 border-t-[#1E3A8A] bg-white shadow-sm transition-all duration-200 hover:shadow-md lg:col-span-7"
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
                  <h3 className="font-editorial mt-4 text-xl font-bold text-[#0F172A]">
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
