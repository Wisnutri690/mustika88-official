import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  ArrowRight,
  CarFront,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  PublicVehicleCard,
  PublicVehicleCardSkeletonGrid,
  resolvePrimaryVehicleImage,
} from '../../components/public/PublicVehicleCard';
import { VehicleAvailabilityBadge } from '../../components/public/VehicleAvailabilityBadge';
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
import { formatRupiah } from '../../utils/formatRupiah';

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
    title: 'Inspeksi Mesin & Sasis',
    description:
      'Setiap unit melalui pengecekan kompresi mesin, transmisi, gardan, serta kelurusan rangka sasis bebas sambungan atau keropos.',
  },
  {
    code: '02',
    title: 'Dokumen & Uji KIR Valid',
    description:
      'BPKB, STNK, faktur, nomor rangka, nomor mesin, hingga buku uji KIR terverifikasi lengkap dan siap proses balik nama.',
  },
  {
    code: '03',
    title: 'Harga Katalog Transparan',
    description:
      'Harga penawaran dan status ketersediaan unit (Ready / Booked) ditampilkan terbuka untuk memudahkan kalkulasi pengadaan.',
  },
  {
    code: '04',
    title: 'Inspeksi Mekanik di Lokasi',
    description:
      'Pembeli dipersilakan membawa mekanik internal untuk mengecek fisik kolong sasis, sistem hidrolik, dan uji jalan di garasi.',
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
): { brandLine: string; continuation: string } {
  const title = heroTitle.trim();
  const brand = companyName.trim() || 'Mustika 88';
  const normalizedBrandPattern = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const brandAtStartRegex = new RegExp(
    `^(mustika\\s*88|${normalizedBrandPattern})\\b([\\s\\-–—:/|•]*)(.*)$`,
    'i',
  );

  const startMatch = title.match(brandAtStartRegex);
  if (startMatch) {
    const brandLine = startMatch[1].trim();
    const trailing = startMatch[3].trim();
    return {
      brandLine,
      continuation: trailing || 'Pusat Penjualan Truk & Kendaraan Angkutan',
    };
  }

  if (
    title.toLowerCase() === brand.toLowerCase() ||
    /^mustika\s*88$/i.test(title) ||
    !title
  ) {
    return {
      brandLine: title || brand,
      continuation: 'Pusat Penjualan Truk & Kendaraan Angkutan',
    };
  }

  return {
    brandLine: brand,
    continuation: title,
  };
}

export function HomePage() {
  const { settings, openWhatsappLead } = usePublicSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const [quickSearch, setQuickSearch] = useState('');
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('');

  const [featuredVehicles, setFeaturedVehicles] = useState<PublicVehicleItem[]>(
    [],
  );
  const [catalogVehicles, setCatalogVehicles] = useState<PublicVehicleItem[]>(
    [],
  );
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
      } else if (newestRes.status === 'fulfilled') {
        setFeaturedVehicles(newestRes.value.items.slice(0, 6));
      } else {
        setFeaturedVehicles([]);
      }
      if (newestRes.status === 'fulfilled') {
        setCatalogVehicles(newestRes.value.items);
      }
    } else if (newestRes.status === 'fulfilled') {
      setFeaturedVehicles(newestRes.value.items.slice(0, 6));
      setCatalogVehicles(newestRes.value.items);
    } else {
      setFeaturedVehicles([]);
      setCatalogVehicles([]);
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
      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      element.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, [location.hash, vehiclesLoading, marketingsLoading]);

  const categories = useMemo<CategorySummary[]>(() => {
    const counts = new Map<string, number>();
    for (const vehicle of catalogVehicles) {
      const cat = vehicle.category?.trim();
      if (!cat) {
        continue;
      }
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [catalogVehicles]);

  const spotlightVehicle = useMemo<PublicVehicleItem | null>(() => {
    return featuredVehicles[0] ?? catalogVehicles[0] ?? null;
  }, [featuredVehicles, catalogVehicles]);

  const displayedCatalogUnits = useMemo<PublicVehicleItem[]>(() => {
    const pool = catalogVehicles.length > 0 ? catalogVehicles : featuredVehicles;
    if (!selectedCategoryTab) {
      return featuredVehicles.length > 0
        ? featuredVehicles
        : pool.slice(0, 6);
    }
    return pool
      .filter(
        (item) =>
          item.category?.trim().toLowerCase() ===
          selectedCategoryTab.toLowerCase(),
      )
      .slice(0, 6);
  }, [catalogVehicles, featuredVehicles, selectedCategoryTab]);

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
  const spotlightImage = spotlightVehicle
    ? resolvePrimaryVehicleImage(spotlightVehicle)
    : null;
  const spotlightPath = spotlightVehicle
    ? `/vehicles/${encodeURIComponent(spotlightVehicle.slug || spotlightVehicle.id)}`
    : '/vehicles';

  return (
    <div className="bg-white text-[#0A0A0A]">
      <section className="border-b border-[#D4D4D8] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-[#D4D4D8] bg-white px-4 py-10 sm:px-6 sm:py-14 lg:col-span-7 lg:border-r lg:border-b-0 lg:py-16 lg:pr-10 lg:pl-8 xl:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]">
            <div>
              <div className="inline-flex items-center gap-2 border border-[#D4D4D8] bg-[#F8F9FA] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A]">
                <span aria-hidden="true" className="h-2 w-2 bg-[#EA580C]" />
                <span>SHOWROOM KENDARAAN NIAGA &amp; TRUK B2B</span>
              </div>

              <h1 className="mt-5 max-w-2xl">
                <span className="block break-words font-display text-5xl font-black uppercase leading-[0.92] tracking-tight text-[#0A0A0A] sm:text-6xl lg:text-[4.5rem]">
                  {heroHeadline.brandLine}
                </span>
                <span className="mt-3 block font-display text-2xl font-bold leading-tight tracking-tight text-[#1E3A8A] sm:text-3xl lg:text-4xl">
                  {heroHeadline.continuation}
                </span>
              </h1>

              <p className="mt-4 max-w-xl font-sans text-sm leading-relaxed text-[#52525B] sm:text-base">
                {heroSubtitle}
              </p>

              <form
                onSubmit={handleQuickSearchSubmit}
                className="mt-7 flex max-w-xl flex-col rounded-none border border-[#0A0A0A] bg-white sm:flex-row"
              >
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={quickSearch}
                    onChange={(event) => setQuickSearch(event.target.value)}
                    placeholder="Cari merek, Canter, Dutro, Dump Truck, Wing Box, atau tahun..."
                    aria-label="Cari unit truk di katalog"
                    className="w-full rounded-none border-0 bg-white py-3 pl-10 pr-3 text-sm text-[#0A0A0A] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#1E3A8A]"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-none border-t border-[#0A0A0A] bg-[#1E3A8A] px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white motion-reduce:transition-none sm:border-t-0 sm:border-l"
                >
                  <span>CARI UNIT</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  to="/vehicles"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-none border border-[#1E3A8A] bg-[#1E3A8A] px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2 motion-reduce:transition-none"
                >
                  <CarFront className="h-4 w-4" aria-hidden="true" />
                  <span>LIHAT SELURUH KATALOG</span>
                </Link>

                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 motion-reduce:transition-none"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>HUBUNGI MARKETING</span>
                </button>
              </div>
            </div>

            <dl className="mt-10 grid grid-cols-3 border-t border-l border-[#D4D4D8] bg-white">
              <div className="border-r border-b border-[#D4D4D8] p-3.5 sm:p-4">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52525B]">
                  STOK TERSEDIA
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0A0A0A] sm:text-2xl">
                  {catalogVehicles.length > 0 ? `${catalogVehicles.length}+` : 'READY'}
                </dd>
              </div>
              <div className="border-r border-b border-[#D4D4D8] p-3.5 sm:p-4">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52525B]">
                  TIPE KAROSERI
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-[#1E3A8A] sm:text-2xl">
                  {categories.length > 0 ? categories.length : 'MULTI'}
                </dd>
              </div>
              <div className="border-r border-b border-[#D4D4D8] p-3.5 sm:p-4">
                <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52525B]">
                  TIM MARKETING
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-[#EA580C] sm:text-2xl">
                  {marketings.length > 0 ? marketings.length : 'AKTIF'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col justify-between bg-[#0A0A0A] p-6 text-white sm:p-8 lg:col-span-5 lg:p-10 xl:pr-[max(2rem,calc((100vw-80rem)/2+2rem))]">
            <div className="flex items-center justify-between gap-3 border-b border-[#262626] pb-3.5">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#EA580C]">
                <span aria-hidden="true" className="h-2 w-2 bg-[#EA580C]" />
                <span>UNIT SOROTAN</span>
              </div>
              {spotlightVehicle ? (
                <VehicleAvailabilityBadge
                  status={spotlightVehicle.status}
                  inverted
                />
              ) : (
                <span className="border border-[#3F3F46] bg-[#141414] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                  KATALOG UTAMA
                </span>
              )}
            </div>

            {vehiclesLoading ? (
              <div
                role="status"
                aria-busy="true"
                aria-label="Memuat unit sorotan"
                className="my-6 space-y-4"
              >
                <div className="aspect-[4/3] w-full animate-pulse rounded-none border border-[#262626] bg-[#141414] motion-reduce:animate-none" />
                <div className="h-6 w-3/4 animate-pulse rounded-none bg-[#1F1F23] motion-reduce:animate-none" />
                <div className="h-8 w-1/2 animate-pulse rounded-none bg-[#1F1F23] motion-reduce:animate-none" />
                <div className="h-11 w-full animate-pulse rounded-none bg-[#1F1F23] motion-reduce:animate-none" />
              </div>
            ) : spotlightVehicle ? (
              <div className="my-5 flex flex-1 flex-col justify-between">
                <div>
                  <Link
                    to={spotlightPath}
                    aria-label={`Lihat detail unit sorotan ${spotlightVehicle.name}`}
                    className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-none border border-[#262626] bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                  >
                    {spotlightImage ? (
                      <img
                        src={spotlightImage}
                        alt={spotlightVehicle.name}
                        className="h-full w-full object-contain p-3"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 text-[#A1A1AA]">
                        <CarFront className="h-10 w-10" aria-hidden="true" />
                        <span className="font-mono text-[11px] uppercase tracking-wider">
                          FOTO UNIT BELUM TERSEDIA
                        </span>
                      </div>
                    )}
                  </Link>

                  <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] tabular-nums text-[#A1A1AA]">
                    {spotlightVehicle.brand} — {spotlightVehicle.model} /{' '}
                    {spotlightVehicle.category}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-black uppercase leading-tight tracking-tight text-white sm:text-3xl">
                    <Link
                      to={spotlightPath}
                      className="hover:text-[#EA580C] focus-visible:outline-none focus-visible:underline"
                    >
                      {spotlightVehicle.name}
                    </Link>
                  </h2>

                  <dl className="mt-4 grid grid-cols-3 border-t border-l border-[#262626]">
                    <div className="border-r border-b border-[#262626] bg-[#141414] px-3 py-2">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                        TAHUN
                      </dt>
                      <dd className="mt-0.5 font-mono text-xs font-bold tabular-nums text-white">
                        {spotlightVehicle.year}
                      </dd>
                    </div>
                    <div className="border-r border-b border-[#262626] bg-[#141414] px-3 py-2">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                        TRANSMISI
                      </dt>
                      <dd className="mt-0.5 truncate font-mono text-xs font-bold uppercase text-white">
                        {spotlightVehicle.transmission || 'MANUAL'}
                      </dd>
                    </div>
                    <div className="border-r border-b border-[#262626] bg-[#141414] px-3 py-2">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                        KONDISI
                      </dt>
                      <dd className="mt-0.5 font-mono text-xs font-bold uppercase text-white">
                        {spotlightVehicle.condition === 'NEW' ? 'BARU' : 'BEKAS'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 border-t border-[#262626] pt-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A1A1AA]">
                      HARGA KATALOG
                    </span>
                    <span className="truncate font-mono text-2xl font-bold tracking-tight tabular-nums text-white sm:text-3xl">
                      {formatRupiah(spotlightVehicle.catalogPrice)}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-12 border border-[#3F3F46]">
                    <Link
                      to={spotlightPath}
                      className="col-span-5 inline-flex min-h-[44px] items-center justify-center rounded-none border-r border-[#3F3F46] bg-[#1E3A8A] px-3 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white motion-reduce:transition-none"
                    >
                      DETAIL UNIT
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsappLead({
                          vehicleId: spotlightVehicle.id,
                          vehicleName: spotlightVehicle.name,
                          vehicleCatalogPrice: spotlightVehicle.catalogPrice,
                          vehicleStatus: spotlightVehicle.status,
                          vehicleImageUrl: spotlightImage,
                          leadSource: 'WEBSITE_CATALOG',
                        })
                      }
                      className="col-span-7 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-none bg-[#EA580C] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white motion-reduce:transition-none"
                    >
                      <MessageCircle
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>TANYA UNIT INI</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="my-6 flex flex-1 flex-col justify-between">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-none border border-[#262626] bg-[#141414]">
                  <img
                    src="/images/backgrounds/hero-truck.jpg"
                    alt={settings.companyName}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="mt-5">
                  <h2 className="font-display text-2xl font-black uppercase text-white">
                    STOK UNIT SIAP OPERASIONAL
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                    Hubungi tim marketing resmi {settings.companyName} untuk
                    daftar ketersediaan unit terbaru hari ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                    className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-none bg-[#EA580C] px-4 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors duration-150 hover:bg-[#C2410C]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>TANYA STOK READY</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="border-b border-[#D4D4D8] bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#1E3A8A]">
                INVENTORI SHOWROOM
              </div>
              <h2 className="mt-1.5 font-display text-3xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-5xl">
                KATALOG UNIT PILIHAN
              </h2>
            </div>

            <Link
              to="/vehicles"
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 self-start rounded-none border border-[#1E3A8A] bg-[#1E3A8A] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2 motion-reduce:transition-none lg:self-auto"
            >
              <span>BUKA KATALOG PENUH</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {categories.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter kategori unit"
              className="flex overflow-x-auto border-y border-[#D4D4D8] bg-[#F8F9FA] scrollbar-none"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategoryTab === ''}
                onClick={() => setSelectedCategoryTab('')}
                className={`-mb-px shrink-0 rounded-none border-r border-b-[3px] border-r-[#D4D4D8] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                  selectedCategoryTab === ''
                    ? 'border-b-[#EA580C] bg-white text-[#0A0A0A]'
                    : 'border-b-transparent text-[#52525B] hover:bg-white hover:text-[#1E3A8A]'
                }`}
              >
                SEMUA ({catalogVehicles.length || featuredVehicles.length})
              </button>
              {categories.map((cat) => {
                const active = selectedCategoryTab === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategoryTab(cat.name)}
                    className={`-mb-px shrink-0 rounded-none border-r border-b-[3px] border-r-[#D4D4D8] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                      active
                        ? 'border-b-[#EA580C] bg-white text-[#0A0A0A]'
                        : 'border-b-transparent text-[#52525B] hover:bg-white hover:text-[#1E3A8A]'
                    }`}
                  >
                    {cat.name} ({cat.count})
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-6">
            {vehiclesLoading ? (
              <PublicVehicleCardSkeletonGrid count={6} />
            ) : vehiclesError ? (
              <div
                role="alert"
                className="flex flex-col items-start justify-between gap-4 rounded-none border border-[#0A0A0A] bg-[#F8F9FA] p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                      GAGAL MEMUAT DATA STOK
                    </h3>
                    <p className="mt-1 text-xs text-[#52525B]">{vehiclesError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadHomepageData()}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-none border border-[#0A0A0A] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] hover:bg-[#1E3A8A] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>MUAT ULANG</span>
                </button>
              </div>
            ) : displayedCatalogUnits.length === 0 ? (
              <div
                role="status"
                className="flex flex-col items-center justify-center rounded-none border border-[#D4D4D8] bg-[#F8F9FA] px-6 py-12 text-center"
              >
                <CarFront
                  className="h-8 w-8 text-[#52525B]"
                  aria-hidden="true"
                />
                <h3 className="mt-3 font-display text-lg font-bold uppercase text-[#0A0A0A]">
                  STOK KATEGORI SEDANG DIPERBARUI
                </h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm">
                  Unit yang baru masuk garasi sedang dalam tahap pengecekan
                  mesin, sasis, dan surat. Hubungi tim marketing untuk info stok
                  hari ini.
                </p>
                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>TANYA STOK READY</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 border-t border-l border-[#D4D4D8] bg-white sm:grid-cols-2 lg:grid-cols-3">
                {displayedCatalogUnits.map((vehicle) => (
                  <PublicVehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    leadSource="WEBSITE_CATALOG"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="border-b border-[#D4D4D8] bg-[#F8F9FA] py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 border-b border-[#D4D4D8] pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#1E3A8A]">
                  KLASIFIKASI KAROSERI
                </div>
                <h2 className="mt-1.5 font-display text-3xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-4xl">
                  INDEKS KATEGORI UNIT
                </h2>
              </div>
              <Link
                to="/vehicles"
                className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#1E3A8A] hover:text-[#EA580C]"
              >
                FILTER KATALOG LENGKAP
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 border-t border-l border-[#D4D4D8] bg-white sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((category, index) => (
                <Link
                  key={category.name}
                  to={`/vehicles?category=${encodeURIComponent(category.name)}`}
                  className="group flex min-w-0 items-center justify-between gap-3 rounded-none border-r border-b border-[#D4D4D8] bg-white p-4 transition-colors duration-150 hover:bg-[#F8F9FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none sm:p-5"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold tabular-nums text-[#EA580C]">
                      {String(index + 1).padStart(2, '0')}
                    </div>
                    <div className="font-editorial mt-1 truncate text-lg font-extrabold uppercase text-[#0A0A0A] group-hover:text-[#1E3A8A]">
                      {category.name}
                    </div>
                    <div className="mt-0.5 font-mono text-xs tabular-nums text-[#52525B]">
                      {category.count} UNIT AKTIF
                    </div>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#52525B] transition-colors duration-150 group-hover:text-[#EA580C] motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-b border-[#D4D4D8] bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 border-b border-[#D4D4D8] pb-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#1E3A8A]">
                PROSEDUR KUALITAS UNIT
              </div>
              <h2 className="mt-1.5 font-display text-3xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-4xl">
                STANDAR CEK FISIK &amp; DOKUMEN
              </h2>
            </div>
            <div className="lg:col-span-5 lg:text-right">
              <p className="max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm lg:ml-auto">
                Seluruh unit melewati verifikasi teknis dan legalitas sebelum
                masuk daftar penawaran resmi {settings.companyName}.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 border-t border-l border-[#D4D4D8] bg-white sm:grid-cols-2 lg:grid-cols-4">
            {SHOWROOM_STANDARDS.map((item) => (
              <div
                key={item.code}
                className="flex flex-col rounded-none border-r border-b border-[#D4D4D8] border-t-[3px] border-t-[#1E3A8A] bg-white p-5 sm:p-6"
              >
                <div className="font-mono text-xs font-bold tabular-nums tracking-[0.18em] text-[#EA580C]">
                  [{item.code}]
                </div>
                <h3 className="font-editorial mt-3 text-lg font-extrabold uppercase text-[#0A0A0A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#52525B]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="tim-marketing"
        className="scroll-mt-20 border-b border-[#D4D4D8] bg-[#F8F9FA] py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 border-b border-[#D4D4D8] pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#1E3A8A]">
                KONSULTASI &amp; PENAWARAN
              </div>
              <h2 className="mt-1.5 font-display text-3xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-4xl">
                TIM MARKETING SHOWROOM
              </h2>
            </div>

            <button
              type="button"
              onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 self-start rounded-none border border-[#0A0A0A] bg-[#EA580C] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none lg:self-auto"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>HUBUNGI MARKETING SIAGA</span>
            </button>
          </div>

          <div className="mt-6">
            {marketingsLoading ? (
              <div
                role="status"
                aria-busy="true"
                aria-label="Memuat daftar tim marketing"
                className="grid grid-cols-1 border-t border-l border-[#D4D4D8] bg-white sm:grid-cols-2 lg:grid-cols-4"
              >
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-none border-r border-b border-[#D4D4D8] bg-white p-5"
                  >
                    <div className="flex items-center gap-3.5 border-b border-[#E5E7EB] pb-4">
                      <div className="h-14 w-14 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-28 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
                        <div className="h-5 w-20 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
                      </div>
                    </div>
                    <div className="mt-4 h-12 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
                    <div className="mt-5 h-10 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
                  </div>
                ))}
              </div>
            ) : marketingsError ? (
              <div
                role="alert"
                className="flex flex-col items-start justify-between gap-4 rounded-none border border-[#0A0A0A] bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                      GAGAL MEMUAT TIM MARKETING
                    </h3>
                    <p className="mt-1 text-xs text-[#52525B]">
                      {marketingsError}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadHomepageData()}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-none border border-[#0A0A0A] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] hover:bg-[#1E3A8A] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>MUAT ULANG</span>
                </button>
              </div>
            ) : marketings.length === 0 ? (
              <div
                role="status"
                className="flex flex-col items-center justify-center rounded-none border border-[#D4D4D8] bg-white px-6 py-12 text-center"
              >
                <Users
                  className="h-7 w-7 text-[#52525B]"
                  aria-hidden="true"
                />
                <h3 className="mt-3 font-display text-lg font-bold uppercase text-[#0A0A0A]">
                  LAYANAN WHATSAPP RESMI SHOWROOM AKTIF
                </h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm">
                  Hubungi nomor WhatsApp resmi showroom kami untuk informasi
                  ketersediaan unit dan negosiasi harga.
                </p>
                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>HUBUNGI SHOWROOM</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 border-t border-l border-[#D4D4D8] bg-white sm:grid-cols-2 lg:grid-cols-4">
                {marketings.map((marketing) => {
                  const firstName =
                    marketing.name.trim().split(/\s+/)[0] || 'Marketing';
                  return (
                    <article
                      key={marketing.id}
                      className="flex flex-col rounded-none border-r border-b border-[#D4D4D8] bg-white p-5 transition-colors duration-150 hover:bg-[#FAFAFA] motion-reduce:transition-none"
                    >
                      <div className="flex items-center gap-3.5 border-b border-[#E5E7EB] pb-4">
                        {marketing.photoUrl ? (
                          <img
                            src={marketing.photoUrl}
                            alt={marketing.name}
                            className="h-14 w-14 shrink-0 rounded-none border border-[#D4D4D8] object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-none border border-[#1E3A8A] bg-[#1E3A8A] font-display text-base font-extrabold text-white">
                            {getInitials(marketing.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-editorial truncate text-lg font-extrabold uppercase text-[#0A0A0A]">
                            {marketing.name}
                          </h3>
                          <div className="mt-1">
                            <StatusBadge
                              status={marketing.status}
                              label="AKTIF"
                              tone="swiss"
                              rounded="none"
                            />
                          </div>
                        </div>
                      </div>

                      <p className="mt-4 flex-1 text-xs leading-relaxed text-[#52525B]">
                        {marketing.bio?.trim() ||
                          `Konsultan penjualan resmi ${settings.companyName}—siap membantu informasi teknis sasis, kelengkapan surat/KIR, dan penawaran harga.`}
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
                        className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none"
                      >
                        <MessageCircle
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>CHAT {firstName.toUpperCase()}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <section
        id="lokasi-showroom"
        className="scroll-mt-20 bg-white py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 border-b border-[#D4D4D8] pb-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#1E3A8A]">
                KUNJUNGAN GARASI
              </div>
              <h2 className="mt-1.5 font-display text-3xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-4xl">
                LOKASI &amp; JAM OPERASIONAL
              </h2>
            </div>
            <div className="lg:col-span-5 lg:text-right">
              <p className="max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm lg:ml-auto">
                Jadwalkan kunjungan cek fisik unit dan uji jalan langsung di
                garasi showroom kami.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 border-t border-l border-[#D4D4D8] bg-white lg:grid-cols-12">
            <div className="rounded-none border-r border-b border-[#D4D4D8] border-t-[3px] border-t-[#1E3A8A] p-6 sm:p-8 lg:col-span-5">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A]">
                ALAMAT RESMI
              </div>
              <h3 className="font-editorial mt-1 text-2xl font-black uppercase text-[#0A0A0A]">
                {settings.companyName}
              </h3>

              <div className="mt-4 flex items-start gap-3 rounded-none border border-[#D4D4D8] border-l-[3px] border-l-[#EA580C] bg-[#F8F9FA] p-4">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A8A]"
                  aria-hidden="true"
                />
                <p className="text-xs leading-relaxed text-[#0A0A0A]">
                  {settings.showroomAddress}
                </p>
              </div>

              <div className="mt-6">
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0A0A0A]">
                  <Clock
                    className="h-4 w-4 text-[#EA580C]"
                    aria-hidden="true"
                  />
                  <span>JAM OPERASIONAL</span>
                </div>
                <dl className="mt-3 divide-y divide-[#E5E7EB] border-y border-[#D4D4D8] text-xs">
                  {OPERATING_DAY_ENTRIES.map((day) => {
                    const hours = settings.operatingHours?.[day.key];
                    return (
                      <div
                        key={day.key}
                        className="flex items-center justify-between gap-4 py-2"
                      >
                        <dt className="font-medium text-[#52525B]">
                          {day.label}
                        </dt>
                        <dd className="font-mono font-bold tabular-nums text-[#0A0A0A]">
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
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-none border border-[#1E3A8A] bg-[#1E3A8A] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none"
                  >
                    <span>GOOGLE MAPS</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openWhatsappLead({ leadSource: 'FLOATING_WA' })}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] motion-reduce:transition-none"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>JANJI KUNJUNGAN</span>
                </button>
              </div>
            </div>

            <div className="rounded-none border-r border-b border-[#D4D4D8] border-t-[3px] border-t-[#0A0A0A] bg-[#F8F9FA] lg:col-span-7">
              {isSafeHttpsEmbedUrl(settings.googleMapsEmbedUrl) ? (
                <iframe
                  title={`Peta Lokasi ${settings.companyName}`}
                  src={settings.googleMapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full min-h-[340px] w-full border-0 lg:min-h-[460px]"
                />
              ) : (
                <div className="flex h-full min-h-[340px] flex-col items-center justify-center p-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-none border border-[#1E3A8A] bg-white text-[#1E3A8A]">
                    <MapPin className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-editorial mt-4 text-xl font-bold uppercase text-[#0A0A0A]">
                    PETA LOKASI SHOWROOM
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#52525B]">
                    {settings.showroomAddress}
                  </p>
                  {isSafeHttpUrl(settings.googleMapsUrl) && (
                    <a
                      href={settings.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-none bg-[#1E3A8A] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#172E6E]"
                    >
                      <span>BUKA RUTE GOOGLE MAPS</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
