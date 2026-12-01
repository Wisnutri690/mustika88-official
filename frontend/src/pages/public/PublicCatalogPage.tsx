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
  CarFront,
  MessageCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PublicPagination } from '../../components/public/PublicPagination';
import {
  PublicVehicleCard,
  PublicVehicleCardSkeletonGrid,
} from '../../components/public/PublicVehicleCard';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import { extractApiError } from '../../services/api';
import { listPublicVehicles } from '../../services/public.service';
import type { PaginationMeta } from '../../types/api';
import type {
  PublicCatalogStatusFilter,
  PublicVehicleItem,
  PublicVehicleSortOption,
} from '../../types/public';
import type { VehicleCondition } from '../../types/vehicle';

const PAGE_LIMIT = 12;

const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

function parseConditionParam(value: string | null): VehicleCondition | '' {
  if (value === 'NEW' || value === 'USED') {
    return value;
  }
  return '';
}

function parseStatusParam(
  value: string | null,
): PublicCatalogStatusFilter | '' {
  if (value === 'AVAILABLE' || value === 'BOOKING') {
    return value;
  }
  return '';
}

function parseSortParam(value: string | null): PublicVehicleSortOption {
  if (value === 'price_asc' || value === 'price_desc' || value === 'newest') {
    return value;
  }
  return 'newest';
}

function parsePageParam(value: string | null): number {
  const parsed = Number.parseInt(value ?? '1', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function PublicCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { openWhatsappLead } = usePublicSettings();

  const urlSearch = searchParams.get('search') ?? '';
  const urlCategory = searchParams.get('category') ?? '';
  const urlCondition = parseConditionParam(searchParams.get('condition'));
  const urlStatus = parseStatusParam(searchParams.get('status'));
  const urlFeatured = searchParams.get('featured') === 'true';
  const urlSort = parseSortParam(searchParams.get('sort'));
  const urlPage = parsePageParam(searchParams.get('page'));

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [items, setItems] = useState<PublicVehicleItem[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(EMPTY_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);

  const requestIdRef = useRef(0);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const updateParams = useCallback(
    (
      updater: (next: URLSearchParams) => void,
      options?: { replace?: boolean },
    ) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          updater(next);
          return next;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    const trimmedInput = searchInput.trim();
    if (trimmedInput === urlSearch.trim()) {
      return;
    }

    const timer = window.setTimeout(() => {
      updateParams(
        (next) => {
          if (trimmedInput) {
            next.set('search', trimmedInput);
          } else {
            next.delete('search');
          }
          next.delete('page');
        },
        { replace: true },
      );
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, urlSearch, updateParams]);

  useEffect(() => {
    let active = true;
    listPublicVehicles({ limit: 50 })
      .then((result) => {
        if (!active) {
          return;
        }
        const unique = Array.from(
          new Set(
            result.items
              .map((item) => item.category?.trim())
              .filter((cat): cat is string => Boolean(cat)),
          ),
        ).sort((a, b) => a.localeCompare(b));
        setAvailableCategories(unique);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const fetchCatalog = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await listPublicVehicles({
        search: urlSearch.trim() || undefined,
        category: urlCategory.trim() || undefined,
        condition: urlCondition || undefined,
        status: urlStatus || undefined,
        featured: urlFeatured ? true : undefined,
        sort: urlSort,
        page: urlPage,
        limit: PAGE_LIMIT,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      setItems(response.items);
      setPagination(response.pagination);
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      setItems([]);
      setPagination(EMPTY_PAGINATION);
      setErrorMessage(extractApiError(error).message);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [
    urlSearch,
    urlCategory,
    urlCondition,
    urlStatus,
    urlFeatured,
    urlSort,
    urlPage,
  ]);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  const mergedCategories = useMemo(() => {
    const set = new Set(availableCategories);
    if (urlCategory.trim()) {
      set.add(urlCategory.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [availableCategories, urlCategory]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (urlSearch.trim()) count++;
    if (urlCategory.trim()) count++;
    if (urlCondition) count++;
    if (urlStatus) count++;
    if (urlFeatured) count++;
    if (urlSort !== 'newest') count++;
    return count;
  }, [urlSearch, urlCategory, urlCondition, urlStatus, urlFeatured, urlSort]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchInput.trim();
    updateParams((next) => {
      if (trimmed) {
        next.set('search', trimmed);
      } else {
        next.delete('search');
      }
      next.delete('page');
    });
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: false });
  };

  const handlePageChange = (nextPage: number) => {
    updateParams((next) => {
      if (nextPage <= 1) {
        next.delete('page');
      } else {
        next.set('page', String(nextPage));
      }
    });
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="min-h-full bg-white py-10 text-[#0A0A0A] sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 border-b border-[#D4D4D8] pb-6 lg:grid-cols-12 lg:items-end">
          <div className="min-w-0 lg:col-span-7">
            <div className="inline-flex items-center gap-2 border border-[#D4D4D8] bg-[#F8F9FA] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A]">
              <span aria-hidden="true" className="h-2 w-2 bg-[#EA580C]" />
              <span>INDEKS INVENTORI UNIT</span>
            </div>
            <h1 className="mt-3 font-display text-4xl font-black uppercase tracking-tight text-[#0A0A0A] sm:text-5xl">
              KATALOG UNIT TRUK
            </h1>
          </div>

          <div className="flex flex-col items-start gap-3.5 lg:col-span-5 lg:items-end lg:text-right">
            <p className="max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm">
              Filter unit berdasarkan tipe karoseri, tahun produksi, kondisi
              baru/bekas, dan urutan harga katalog.
            </p>
            <button
              type="button"
              onClick={() => openWhatsappLead({ leadSource: 'WEBSITE_CATALOG' })}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>KONSULTASI PENGADAAN UNIT</span>
            </button>
          </div>
        </div>

        <section
          aria-label="Filter dan pencarian katalog"
          className="mt-6 rounded-none border border-[#D4D4D8] border-t-[3px] border-t-[#1E3A8A] bg-white"
        >
          <div className="flex flex-col border-b border-[#D4D4D8] sm:flex-row">
            <form
              onSubmit={handleSearchSubmit}
              className="relative flex min-w-0 flex-1 items-center"
            >
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari merek truk, Canter, Dutro, Dump Truck, Wing Box, atau tahun..."
                aria-label="Cari unit truk"
                className="w-full rounded-none border-0 bg-white py-3 pl-10 pr-4 text-sm text-[#0A0A0A] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#1E3A8A]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-none border-l border-[#D4D4D8] bg-[#1E3A8A] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white motion-reduce:transition-none"
              >
                CARI
              </button>
            </form>

            <div className="flex border-t border-[#D4D4D8] sm:border-t-0">
              <button
                type="button"
                onClick={() => setMobileFilterOpen((prev) => !prev)}
                aria-expanded={mobileFilterOpen}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-none border-r border-[#D4D4D8] bg-[#F8F9FA] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] hover:bg-[#E5E7EB] md:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>FILTER</span>
                {activeFilterCount > 0 && (
                  <span className="rounded-none bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-none border-l border-[#D4D4D8] bg-white px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] transition-colors duration-150 hover:bg-[#0A0A0A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>RESET</span>
                </button>
              )}
            </div>
          </div>

          <div
            className={`grid-cols-1 divide-y divide-[#D4D4D8] bg-[#F8F9FA] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x ${
              mobileFilterOpen ? 'grid' : 'hidden md:grid'
            }`}
          >
            <div className="p-3 sm:border-r sm:border-b sm:border-[#D4D4D8] lg:border-0">
              <label
                htmlFor="filter-category"
                className="mb-1 block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E3A8A]"
              >
                KATEGORI KAROSERI
              </label>
              <select
                id="filter-category"
                value={urlCategory}
                onChange={(event) =>
                  updateParams((next) => {
                    const val = event.target.value;
                    if (val) next.set('category', val);
                    else next.delete('category');
                    next.delete('page');
                  })
                }
                className="w-full rounded-none border border-[#D4D4D8] bg-white px-2.5 py-2 text-xs font-semibold text-[#0A0A0A] focus:border-[#1E3A8A] focus:outline-none"
              >
                <option value="">Semua Kategori</option>
                {mergedCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3 sm:border-b sm:border-[#D4D4D8] lg:border-0">
              <label
                htmlFor="filter-condition"
                className="mb-1 block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E3A8A]"
              >
                KONDISI UNIT
              </label>
              <select
                id="filter-condition"
                value={urlCondition}
                onChange={(event) =>
                  updateParams((next) => {
                    const val = event.target.value;
                    if (val) next.set('condition', val);
                    else next.delete('condition');
                    next.delete('page');
                  })
                }
                className="w-full rounded-none border border-[#D4D4D8] bg-white px-2.5 py-2 text-xs font-semibold text-[#0A0A0A] focus:border-[#1E3A8A] focus:outline-none"
              >
                <option value="">Semua Kondisi</option>
                <option value="NEW">Unit Baru</option>
                <option value="USED">Unit Bekas</option>
              </select>
            </div>

            <div className="p-3 sm:border-r sm:border-[#D4D4D8] lg:border-0">
              <label
                htmlFor="filter-status"
                className="mb-1 block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E3A8A]"
              >
                STATUS KETERSEDIAAN
              </label>
              <select
                id="filter-status"
                value={urlStatus}
                onChange={(event) =>
                  updateParams((next) => {
                    const val = event.target.value;
                    if (val) next.set('status', val);
                    else next.delete('status');
                    next.delete('page');
                  })
                }
                className="w-full rounded-none border border-[#D4D4D8] bg-white px-2.5 py-2 text-xs font-semibold text-[#0A0A0A] focus:border-[#1E3A8A] focus:outline-none"
              >
                <option value="">Ready &amp; Booked</option>
                <option value="AVAILABLE">Ready</option>
                <option value="BOOKING">Booked</option>
              </select>
            </div>

            <div className="p-3">
              <label
                htmlFor="filter-sort"
                className="mb-1 block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E3A8A]"
              >
                URUTKAN HARGA / WAKTU
              </label>
              <select
                id="filter-sort"
                value={urlSort}
                onChange={(event) =>
                  updateParams((next) => {
                    const val = event.target.value;
                    if (val && val !== 'newest') next.set('sort', val);
                    else next.delete('sort');
                    next.delete('page');
                  })
                }
                className="w-full rounded-none border border-[#D4D4D8] bg-white px-2.5 py-2 text-xs font-semibold text-[#0A0A0A] focus:border-[#1E3A8A] focus:outline-none"
              >
                <option value="newest">Terbaru Ditambahkan</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
              </select>
            </div>

            <div className="flex items-end p-3 sm:col-span-2 sm:border-t sm:border-[#D4D4D8] lg:col-span-1 lg:border-t-0">
              <button
                type="button"
                aria-pressed={urlFeatured}
                onClick={() =>
                  updateParams((next) => {
                    if (!urlFeatured) next.set('featured', 'true');
                    else next.delete('featured');
                    next.delete('page');
                  })
                }
                className={`inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-none border px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                  urlFeatured
                    ? 'border-[#0A0A0A] bg-[#EA580C] text-white'
                    : 'border-[#D4D4D8] bg-white text-[#0A0A0A] hover:border-[#1E3A8A] hover:text-[#1E3A8A]'
                }`}
              >
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>UNIT SOROTAN</span>
              </button>
            </div>
          </div>

          {mergedCategories.length > 0 && (
            <div
              role="tablist"
              aria-label="Tab kategori unit"
              className="flex overflow-x-auto border-t border-[#D4D4D8] bg-white scrollbar-none"
            >
              <button
                type="button"
                role="tab"
                aria-selected={urlCategory === ''}
                onClick={() =>
                  updateParams((next) => {
                    next.delete('category');
                    next.delete('page');
                  })
                }
                className={`-mb-px shrink-0 rounded-none border-r border-b-[3px] border-r-[#E5E7EB] px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                  urlCategory === ''
                    ? 'border-b-[#EA580C] bg-white text-[#0A0A0A]'
                    : 'border-b-transparent bg-[#F8F9FA] text-[#52525B] hover:bg-white hover:text-[#1E3A8A]'
                }`}
              >
                SEMUA
              </button>
              {mergedCategories.map((cat) => {
                const active = urlCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() =>
                      updateParams((next) => {
                        if (active) next.delete('category');
                        else next.set('category', cat);
                        next.delete('page');
                      })
                    }
                    className={`-mb-px shrink-0 rounded-none border-r border-b-[3px] border-r-[#E5E7EB] px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                      active
                        ? 'border-b-[#EA580C] bg-white text-[#0A0A0A]'
                        : 'border-b-transparent bg-[#F8F9FA] text-[#52525B] hover:bg-white hover:text-[#1E3A8A]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {!loading && !errorMessage && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#D4D4D8] pb-3 font-mono text-xs uppercase tracking-wider tabular-nums text-[#52525B]">
            <div>
              TOTAL INVENTORI //{' '}
              <span className="font-bold text-[#1E3A8A]">
                {pagination.total}
              </span>{' '}
              UNIT TERDAFTAR
            </div>
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <PublicVehicleCardSkeletonGrid count={6} />
          ) : errorMessage ? (
            <div
              role="alert"
              className="flex flex-col items-start justify-between gap-4 rounded-none border border-[#0A0A0A] bg-[#F8F9FA] p-5 sm:flex-row sm:items-center sm:p-6"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                    GAGAL MEMUAT DAFTAR KATALOG
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                    {errorMessage}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void fetchCatalog()}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-none border border-[#0A0A0A] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0A0A0A] hover:bg-[#1E3A8A] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>MUAT ULANG</span>
              </button>
            </div>
          ) : items.length === 0 ? (
            <div
              role="status"
              className="flex flex-col items-center justify-center rounded-none border border-[#D4D4D8] bg-[#F8F9FA] px-6 py-14 text-center"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-none border border-[#D4D4D8] bg-white text-[#52525B]">
                <CarFront className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-black uppercase text-[#0A0A0A]">
                UNIT YANG DICARI BELUM DITEMUKAN
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm">
                Ubah kata kunci pencarian atau atur ulang filter. Untuk
                spesifikasi sasis atau karoseri khusus, hubungi konsultan
                penjualan kami.
              </p>
              <div className="mt-5">
                {activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-none border border-[#1E3A8A] bg-[#1E3A8A] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#172E6E]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>RESET SEMUA FILTER</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsappLead({ leadSource: 'WEBSITE_CATALOG' })
                    }
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-none border border-[#0A0A0A] bg-[#EA580C] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>TANYAKAN STOK LAIN</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 border-t border-l border-[#D4D4D8] bg-white sm:grid-cols-2 lg:grid-cols-3">
                {items.map((vehicle) => (
                  <PublicVehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    leadSource="WEBSITE_CATALOG"
                  />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <PublicPagination
                  pagination={pagination}
                  onPageChange={handlePageChange}
                  itemLabel="unit kendaraan"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
