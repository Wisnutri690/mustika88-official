import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../../types/api';

export interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
}

function buildPageNumbers(current: number, totalPages: number): number[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const start = Math.max(1, current - 2);
  const end = Math.min(totalPages, start + 4);
  const adjustedStart = Math.max(1, end - 4);

  const pages: number[] = [];
  for (let p = adjustedStart; p <= end; p++) {
    pages.push(p);
  }
  return pages;
}

export function Pagination({
  pagination,
  onPageChange,
  itemLabel = 'data',
}: PaginationProps) {
  const { page, limit, total, totalPages } = pagination;
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="flex items-center justify-between rounded-md border border-[#E2E8F0] bg-white px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
      <div>
        Menampilkan <span className="font-bold text-[#0F172A]">{startItem}</span>–
        <span className="font-bold text-[#0F172A]">{endItem}</span> dari{' '}
        <span className="font-bold text-[#0F172A]">{total}</span> {itemLabel}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 font-sans font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Sebelumnya
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`min-w-[32px] rounded-sm border px-2.5 py-1.5 font-bold transition-colors ${
              num === page
                ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                : 'border-slate-300 bg-white text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 font-sans font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Berikutnya
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
