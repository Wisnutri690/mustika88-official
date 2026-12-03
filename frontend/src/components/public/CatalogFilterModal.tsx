import { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';

export interface CatalogFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  brands: string[];
  models: string[];
  categories: string[];
  initialBrand: string;
  initialCategory: string;
  onApply: (filters: { brand: string; category: string }) => void;
  onReset: () => void;
}

export function CatalogFilterModal({
  isOpen,
  onClose,
  brands,
  models,
  categories,
  initialBrand,
  initialCategory,
  onApply,
  onReset,
}: CatalogFilterModalProps) {
  const [draftBrand, setDraftBrand] = useState(initialBrand);
  const [draftCategory, setDraftCategory] = useState(initialCategory);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setDraftBrand(initialBrand);
    setDraftCategory(initialCategory);
  }, [isOpen, initialBrand, initialCategory]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const brandLowerSet = new Set(brands.map((b) => b.toLowerCase()));
  const uniqueModels = models.filter(
    (model) => !brandLowerSet.has(model.toLowerCase()),
  );

  const handleReset = () => {
    setDraftBrand('');
    setDraftCategory('');
    onReset();
    onClose();
  };

  const handleApply = () => {
    onApply({
      brand: draftBrand,
      category: draftCategory,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-filter-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-300 border-t-4 border-t-[#1E3A8A] bg-white shadow-xl sm:max-w-md sm:rounded-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#1E3A8A]" />
            <h2
              id="catalog-filter-modal-title"
              className="font-display text-base font-bold uppercase tracking-tight text-[#0F172A] sm:text-lg"
            >
              Filter Katalog
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup filter"
            className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-slate-300 hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
          <div>
            <label
              htmlFor="modal-filter-brand"
              className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]"
            >
              Merk / Model
            </label>
            <select
              id="modal-filter-brand"
              value={draftBrand}
              onChange={(event) => setDraftBrand(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
            >
              <option value="">Semua Merk / Model</option>
              {brands.length > 0 && (
                <optgroup label="Merk">
                  {brands.map((brand) => (
                    <option key={`brand-${brand}`} value={brand}>
                      {brand}
                    </option>
                  ))}
                </optgroup>
              )}
              {uniqueModels.length > 0 && (
                <optgroup label="Model">
                  {uniqueModels.map((model) => (
                    <option key={`model-${model}`} value={model}>
                      {model}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div>
            <div className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E3A8A]">
              Jenis Karoseri / Kategori
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraftCategory('')}
                className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold uppercase transition-colors ${
                  draftCategory === ''
                    ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                    : 'border-slate-300 bg-[#F8FAFC] text-[#334155] hover:border-[#1E3A8A]'
                }`}
              >
                Semua
              </button>
              {categories.map((cat) => {
                const isSelected = draftCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setDraftCategory(isSelected ? '' : cat)
                    }
                    className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold uppercase transition-colors ${
                      isSelected
                        ? 'border-[#EA580C] bg-[#EA580C] text-white'
                        : 'border-slate-300 bg-[#F8FAFC] text-[#334155] hover:border-[#1E3A8A]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 border-t border-slate-200 bg-[#F8FAFC] px-4 py-3.5 sm:px-5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#334155] transition-colors hover:border-[#EA580C] hover:text-[#EA580C]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="inline-flex flex-[1.5] items-center justify-center rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
          >
            Terapkan
          </button>
        </div>
      </div>
    </div>
  );
}
