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
  Sparkles,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PublicPagination } from '../../components/public/PublicPagination';
import { PublicVehicleCard } from '../../components/public/PublicVehicleCard';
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

  // Debounce keyword search -> URL search param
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

  // Load distinct category choices from active public units once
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
        // Non-critical enhancement; active category from URL remains usable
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
    <div className="bg-slate-50 py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Showroom Inventory
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Katalog Kendaraan
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Temukan unit kendaraan baru dan bekas terkurasi dengan harga
              transparan dan status terkini.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openWhatsappLead({ leadSource: 'WEBSITE_CATALOG' })}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 sm:self-auto"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Tanya Rekomendasi Unit</span>
          </button>
        </div>

        {/* Search + Filter Panel */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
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
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </form>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen((prev) => !prev)}
                aria-expanded={mobileFilterOpen}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 md:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Filter & Urutkan</span>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Grid (collapsible on mobile, always visible on md+) */}
          <div
            className={`mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5 ${
              mobileFilterOpen ? 'grid' : 'hidden md:grid'
            }`}
          >
            <div>
              <label
                htmlFor="filter-category"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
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
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
              >
                <option value="">Semua Kondisi</option>
                <option value="NEW">Baru (NEW)</option>
                <option value="USED">Bekas (USED)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-status"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
              >
                <option value="">Tersedia & Booking</option>
                <option value="AVAILABLE">Available (Tersedia)</option>
                <option value="BOOKING">Booking</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-sort"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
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
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  urlFeatured
                    ? 'border-amber-500 bg-amber-50 text-amber-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>Unit Unggulan Saja</span>
              </button>
            </div>
          </div>

          {mergedCategories.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <Filter className="h-3 w-3" />
                Kategori cepat:
              </span>
              <button
                type="button"
                onClick={() =>
                  updateParams((next) => {
                    next.delete('category');
                    next.delete('page');
                  })
                }
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  urlCategory === ''
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Result Count Summary */}
        {!loading && !errorMessage && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div>
              Ditemukan{' '}
              <span className="font-bold text-slate-900">
                {pagination.total}
              </span>{' '}
              unit kendaraan sesuai filter Anda.
            </div>
          </div>
        )}

        {/* Catalog Results */}
        <div className="mt-4">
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
            <EmptyState
              title="Tidak Ada Unit yang Cocok"
              description="Coba ubah kata kunci pencarian atau reset filter kategori, kondisi, maupun status unit."
              action={
                activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Tanya Ketersediaan Stok</span>
                  </button>
                )
              }
            />
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
