import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ArrowLeft, MessageCircle, RotateCcw } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  if (value === 'AVAILABLE' || value === 'BOOKING' || value === 'SOLD') {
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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { openWhatsappLead } = usePublicSettings();

  const handleGoBack = () => {
    const historyState = window.history.state as { idx?: number } | null;
    if (typeof historyState?.idx === 'number' && historyState.idx > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const urlSearch = searchParams.get('search') ?? '';
  const urlBrand = searchParams.get('brand') ?? '';
  const urlCategory = searchParams.get('category') ?? '';
  const urlCondition = parseConditionParam(searchParams.get('condition'));
  const urlStatus = parseStatusParam(searchParams.get('status'));
  const urlFeatured = searchParams.get('featured') === 'true';
  const urlSort = parseSortParam(searchParams.get('sort'));
  const urlPage = parsePageParam(searchParams.get('page'));

  const [items, setItems] = useState<PublicVehicleItem[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(EMPTY_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);

  const requestIdRef = useRef(0);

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
    let active = true;
    listPublicVehicles({ limit: 50 })
      .then((result) => {
        if (!active) {
          return;
        }
        const uniqueCategories = Array.from(
          new Set(
            result.items
              .map((item) => item.category?.trim())
              .filter((cat): cat is string => Boolean(cat)),
          ),
        ).sort((a, b) => a.localeCompare(b));
        const uniqueBrands = Array.from(
          new Set(
            result.items
              .map((item) => item.brand?.trim())
              .filter((brand): brand is string => Boolean(brand)),
          ),
        ).sort((a, b) => a.localeCompare(b));

        setAvailableCategories(uniqueCategories);
        setAvailableBrands(uniqueBrands);
      })
      .catch(() => {
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchCatalog = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setErrorMessage(null);

    const trimmedSearch = urlSearch.trim();
    const trimmedBrand = urlBrand.trim();
    const hasBothSearchAndBrand = Boolean(trimmedSearch && trimmedBrand);

    try {
      const response = await listPublicVehicles({
        search: trimmedSearch || trimmedBrand || undefined,
        category: urlCategory.trim() || undefined,
        condition: urlCondition || undefined,
        status: urlStatus || undefined,
        featured: urlFeatured ? true : undefined,
        sort: urlSort,
        page: hasBothSearchAndBrand ? 1 : urlPage,
        limit: hasBothSearchAndBrand ? 50 : PAGE_LIMIT,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      if (hasBothSearchAndBrand) {
        const brandNeedle = trimmedBrand.toLowerCase();
        const filtered = response.items.filter(
          (item) =>
            item.brand.toLowerCase().includes(brandNeedle) ||
            item.model.toLowerCase().includes(brandNeedle) ||
            item.name.toLowerCase().includes(brandNeedle),
        );
        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
        const safePage = Math.min(urlPage, totalPages);
        const start = (safePage - 1) * PAGE_LIMIT;
        setItems(filtered.slice(start, start + PAGE_LIMIT));
        setPagination({
          page: safePage,
          limit: PAGE_LIMIT,
          total,
          totalPages,
        });
      } else {
        setItems(response.items);
        setPagination(response.pagination);
      }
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
    urlBrand,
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

  const mergedBrands = useMemo(() => {
    const set = new Set(availableBrands);
    if (urlBrand.trim()) {
      set.add(urlBrand.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [availableBrands, urlBrand]);

  const hasAnyActiveFilter = Boolean(
    urlSearch.trim() ||
      urlBrand.trim() ||
      urlCategory.trim() ||
      urlCondition ||
      urlStatus ||
      urlFeatured ||
      urlSort !== 'newest',
  );

  const handleResetFilters = () => {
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
    <div className="relative min-h-full overflow-hidden bg-blueprint-grid py-6 sm:py-10">
      <BlueprintBackdrop
        variant="cargo"
        position="right"
        watermarkText="HEAVY DUTY TRUCKS"
      />
      <BlueprintBackdrop
        variant="heavy"
        position="left"
        watermarkText="MUSTIKA 88"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealOnScroll initialVisible>
          <div className="mb-3">
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-900/15 bg-white px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#1E3A8A] shadow-sm transition-colors hover:border-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white active:scale-[0.98]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Kembali</span>
            </button>
          </div>
          <div className="flex flex-col gap-3 border-b border-slate-900/15 pb-4 sm:flex-row sm:items-end sm:justify-between sm:pb-5">
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-black leading-tight tracking-[-0.025em] text-slate-900 sm:text-4xl">
                Katalog <span className="text-[#1E3A8A]">Unit</span>
              </h1>
              <p className="mt-1 font-sans text-sm font-medium text-slate-600 sm:text-base">
                Daftar stok truk &amp; kendaraan niaga siap kerja di garasi kami
              </p>
            </div>

            <button
              type="button"
              onClick={() => openWhatsappLead({ leadSource: 'WEBSITE_CATALOG' })}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#166534] sm:w-auto"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Bantu Carikan Unit</span>
            </button>
          </div>
        </RevealOnScroll>

        <RevealOnScroll
          initialVisible
          delayMs={70}
          className="mt-4 overflow-hidden rounded-xl border border-slate-900/15 bg-white shadow-sm sm:mt-5"
        >
          <div aria-hidden="true" className="flex h-1 w-full">
            <div className="w-3/4 bg-[#1E3A8A]" />
            <div className="w-[12.5%] bg-fleet-stripes" />
            <div className="w-[12.5%] bg-[#EA580C]" />
          </div>
          <div className="p-3 sm:p-4">
            <div className="space-y-3">
              <div>
                <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Merk
                </div>
                <div
                  role="group"
                  aria-label="Filter merk kendaraan"
                  className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 scrollbar-none"
                >
                  <button
                    type="button"
                    aria-pressed={urlBrand === ''}
                    onClick={() =>
                      updateParams((next) => {
                        next.delete('brand');
                        next.delete('page');
                      })
                    }
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors ${
                      urlBrand === ''
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-sm'
                        : 'border-slate-900/15 bg-white text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]'
                    }`}
                  >
                    Semua
                  </button>
                  {mergedBrands.map((brand) => {
                    const active = urlBrand === brand;
                    return (
                      <button
                        key={brand}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updateParams((next) => {
                            if (active) next.delete('brand');
                            else next.set('brand', brand);
                            next.delete('page');
                          })
                        }
                        className={`shrink-0 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-sm'
                            : 'border-slate-900/15 bg-white text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]'
                        }`}
                      >
                        {brand}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-900/10 pt-3">
                <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Model / Karoseri
                </div>
                <div
                  role="group"
                  aria-label="Filter model atau karoseri"
                  className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 scrollbar-none"
                >
                  <button
                    type="button"
                    aria-pressed={urlCategory === ''}
                    onClick={() =>
                      updateParams((next) => {
                        next.delete('category');
                        next.delete('page');
                      })
                    }
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors ${
                      urlCategory === ''
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-sm'
                        : 'border-slate-900/15 bg-white text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]'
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
                        aria-pressed={active}
                        onClick={() =>
                          updateParams((next) => {
                            if (active) next.delete('category');
                            else next.set('category', cat);
                            next.delete('page');
                          })
                        }
                        className={`shrink-0 rounded-full border px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-sm'
                            : 'border-slate-900/15 bg-white text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </RevealOnScroll>

        {!loading && !errorMessage && (
          <RevealOnScroll className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/15 pb-2.5 text-sm font-medium text-slate-600">
            <div>
              Menampilkan{' '}
              <span className="font-mono font-bold tabular-nums text-[#1E3A8A]">
                {pagination.total}
              </span>{' '}
              unit
              {urlBrand.trim() && (
                <span className="ml-1.5 font-semibold text-[#EA580C]">
                  ({urlBrand.trim()})
                </span>
              )}
            </div>
            {hasAnyActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#EA580C] hover:text-[#C2410C]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </RevealOnScroll>
        )}

        <div className="mt-4">
          {loading ? (
            <LoadingState
              message="Memuat daftar stok unit..."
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
                title="Unit yang Dicari Belum Ketemu"
                description="Coba pilih kombinasi merk atau model lain, atau reset filter. Kalau sedang cari spek truk tertentu, chat marketing kami siapa tahu baru masuk garasi."
                action={
                  hasAnyActiveFilter ? (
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
                      <span>Tanyakan Stok Lain</span>
                    </button>
                  )
                }
              />
            </RevealOnScroll>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {items.map((vehicle, index) => (
                  <RevealOnScroll
                    key={vehicle.id}
                    delayMs={(index % 4) * 45}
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
