import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  Filter,
  MessageCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { BlueprintBackdrop } from '../../components/public/BlueprintBackdrop';
import { PublicPagination } from '../../components/public/PublicPagination';
import { PublicVehicleCard } from '../../components/public/PublicVehicleCard';
import { RevealOnScroll } from '../../components/public/RevealOnScroll';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { LoadingState } from '../../components/ui/LoadingState';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import { extractApiError } from '../../services/api';
import { listPublicVehicles } from '../../services/public.service';
import type { PaginationMeta } from '../../types/api';
import type {
  PublicVehicleItem,
  PublicVehicleSortOption,
  PublicVehicleStatus,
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

function parseStatusParam(value: string | null): PublicVehicleStatus | '' {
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
      .catch(() => {
        // Non-critical enhancement; active URL category stays usable
      });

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-full overflow-hidden bg-blueprint-grid py-10 sm:py-14">
      <BlueprintBackdrop
        variant="cargo"
        position="right"
        tag="MUSTIKA 88 // KATALOG INVENTORI"
        watermarkText="COMMERCIAL FLEET"
      />
      <BlueprintBackdrop
        variant="heavy"
        position="left"
        tag="MUSTIKA 88 // UNIT TERSEDIA"
        watermarkText="MUSTIKA 88"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Page Header (Swiss Grid + Kinetic Scale) */}
        <RevealOnScroll initialVisible>
          <div className="grid grid-cols-1 gap-5 border-b border-slate-900/15 pb-6 lg:grid-cols-12 lg:items-end">
            <div className="min-w-0 lg:col-span-7">
              <div className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-[#EA580C] tabular-nums">
                01 / KATALOG INVENTORI RESMI
              </div>
              <h1 className="mt-2 text-[#0F172A]">
                <span className="block font-sans text-base font-normal tracking-normal text-slate-600 sm:text-xl">
                  Telusuri unit tersedia &amp; status booking —
                </span>
                <span className="mt-1 block font-display text-3xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-5xl">
                  Katalog{' '}
                  <span className="font-black text-[#1E3A8A]">Kendaraan</span>
                </span>
              </h1>
            </div>

            <div className="flex flex-col items-start gap-3.5 lg:col-span-5 lg:items-end lg:text-right">
              <p className="max-w-md font-sans text-sm font-normal leading-relaxed text-slate-600">
                Cari unit kendaraan baru maupun bekas berdasarkan kategori, kondisi,
                status ketersediaan, dan urutan harga katalog.
              </p>
              <button
                type="button"
                onClick={() => openWhatsappLead({ leadSource: 'WEBSITE_CATALOG' })}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Tanya Rekomendasi Unit</span>
              </button>
            </div>
          </div>
        </RevealOnScroll>

        {/* Search + Filter Toolbar */}
        <RevealOnScroll
          initialVisible
          delayMs={70}
          className="mt-7 overflow-hidden rounded-xl border border-slate-900/15 bg-white shadow-sm"
        >
          <div aria-hidden="true" className="flex h-1 w-full">
            <div className="w-3/4 bg-[#1E3A8A]" />
            <div className="w-[12.5%] bg-fleet-stripes" />
            <div className="w-[12.5%] bg-[#EA580C]" />
          </div>
          <div className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <form
                onSubmit={handleSearchSubmit}
                className="relative min-w-0 flex-1"
              >
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Cari merek, model, tahun, atau nama unit..."
                  aria-label="Cari kendaraan"
                  className="w-full rounded-lg border border-slate-900/15 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E3A8A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                />
              </form>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen((prev) => !prev)}
                  aria-expanded={mobileFilterOpen}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-900/15 bg-white px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:border-[#1E3A8A] md:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Filter &amp; Urutkan</span>
                  {activeFilterCount > 0 && (
                    <span className="rounded-md bg-[#EA580C] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-900/15 bg-white px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:border-[#EA580C] hover:text-[#EA580C]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            <div
              className={`mt-4 grid grid-cols-1 gap-3 border-t border-slate-900/10 pt-4 sm:grid-cols-2 lg:grid-cols-5 ${
                mobileFilterOpen ? 'grid' : 'hidden md:grid'
              }`}
            >
              <div>
                <label
                  htmlFor="filter-category"
                  className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]"
                >
                  Kategori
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
                  className="w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
                >
                  <option value="">Semua Kategori</option>
                  {mergedCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-condition"
                  className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]"
                >
                  Kondisi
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
                  className="w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
                >
                  <option value="">Semua Kondisi</option>
                  <option value="NEW">Baru (NEW)</option>
                  <option value="USED">Bekas (USED)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-status"
                  className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]"
                >
                  Status Unit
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
                  className="w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
                >
                  <option value="">Tersedia &amp; Booking</option>
                  <option value="AVAILABLE">Available (Tersedia)</option>
                  <option value="BOOKING">Booking</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-sort"
                  className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]"
                >
                  Urutkan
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
                  className="w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
                >
                  <option value="newest">Terbaru Ditambahkan</option>
                  <option value="price_asc">Harga Terendah</option>
                  <option value="price_desc">Harga Tertinggi</option>
                </select>
              </div>

              <div className="flex items-end">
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
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                    urlFeatured
                      ? 'border-[#EA580C] bg-[#EA580C] text-white'
                      : 'border-slate-900/15 bg-white text-[#334155] hover:border-[#EA580C] hover:text-[#EA580C]'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>Unit Unggulan</span>
                </button>
              </div>
            </div>

            {mergedCategories.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-900/10 pt-3">
                <span className="mr-1 inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  <Filter className="h-3 w-3 text-[#1E3A8A]" />
                  Kategori:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateParams((next) => {
                      next.delete('category');
                      next.delete('page');
                    })
                  }
                  className={`rounded-lg border px-3 py-1 font-mono text-[11px] font-semibold uppercase transition-colors ${
                    urlCategory === ''
                      ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                      : 'border-slate-900/15 bg-[#F8FAFC] text-[#334155] hover:border-[#1E3A8A]'
                  }`}
                >
                  Semua
                </button>
                {mergedCategories.map((cat) => {
                  const active = urlCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        updateParams((next) => {
                          if (active) next.delete('category');
                          else next.set('category', cat);
                          next.delete('page');
                        })
                      }
                      className={`rounded-lg border px-3 py-1 font-mono text-[11px] font-semibold uppercase transition-colors ${
                        active
                          ? 'border-[#EA580C] bg-[#EA580C] text-white'
                          : 'border-slate-900/15 bg-[#F8FAFC] text-[#334155] hover:border-[#1E3A8A]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </RevealOnScroll>

        {/* Result Count */}
        {!loading && !errorMessage && (
          <RevealOnScroll className="mt-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/15 pb-3 font-mono text-xs tabular-nums text-[#334155]">
            <div>
              TOTAL HASIL //{' '}
              <span className="font-semibold text-[#1E3A8A]">{pagination.total}</span>{' '}
              UNIT DITEMUKAN
            </div>
          </RevealOnScroll>
        )}

        {/* Catalog Results */}
        <div className="mt-5">
          {loading ? (
            <LoadingState
              message="Memuat daftar kendaraan katalog..."
              variant="card"
            />
          ) : errorMessage ? (
            <ErrorAlert
              title="Gagal Memuat Katalog"
              message={errorMessage}
              onRetry={() => void fetchCatalog()}
            />
          ) : items.length === 0 ? (
            <RevealOnScroll>
              <EmptyState
                title="Tidak Ada Unit yang Cocok"
                description="Coba ubah kata kunci pencarian atau reset filter kategori, kondisi, maupun status unit."
                action={
                  activeFilterCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1D4ED8]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Semua Filter</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsappLead({ leadSource: 'WEBSITE_CATALOG' })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#166534]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Tanya Ketersediaan Stok</span>
                    </button>
                  )
                }
              />
            </RevealOnScroll>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((vehicle, index) => (
                  <RevealOnScroll
                    key={vehicle.id}
                    delayMs={(index % 3) * 60}
                    className="flex flex-col [&>*]:w-full [&>*]:flex-1"
                  >
                    <PublicVehicleCard
                      vehicle={vehicle}
                      leadSource="WEBSITE_CATALOG"
                    />
                  </RevealOnScroll>
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <RevealOnScroll>
                  <PublicPagination
                    pagination={pagination}
                    onPageChange={handlePageChange}
                    itemLabel="unit kendaraan"
                  />
                </RevealOnScroll>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
