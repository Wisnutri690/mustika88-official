import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../../types/api';

export interface PublicPaginationProps {
  pagination: PaginationMeta;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
}

function buildPageNumbers(current: number, totalPages: number): number[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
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

export function PublicPagination({
  pagination,
  onPageChange,
  itemLabel = 'unit',
}: PublicPaginationProps) {
  const { page, limit, total, totalPages } = pagination;
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <nav
      aria-label="Navigasi halaman katalog"
      className="flex flex-col gap-3 rounded-none border border-[#D4D4D8] bg-white px-4 py-3 text-xs text-[#52525B] sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="text-center font-mono uppercase tracking-wider tabular-nums sm:text-left">
        MENAMPILKAN{' '}
        <span className="font-bold text-[#0A0A0A]">{startItem}</span>–
        <span className="font-bold text-[#0A0A0A]">{endItem}</span> DARI{' '}
        <span className="font-bold text-[#0A0A0A]">{total}</span>{' '}
        {itemLabel.toUpperCase()}
      </div>

      <div className="flex flex-wrap items-center justify-center border-t border-l border-[#D4D4D8]">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-none border-r border-b border-[#D4D4D8] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0A0A0A] transition-colors duration-150 hover:bg-[#F8F9FA] hover:text-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">SEBELUMNYA</span>
        </button>

        {pageNumbers.map((num) => {
          const isCurrent = num === page;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onPageChange(num)}
              aria-current={isCurrent ? 'page' : undefined}
              className={`min-h-[36px] min-w-[36px] rounded-none border-r border-b border-[#D4D4D8] px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] motion-reduce:transition-none ${
                isCurrent
                  ? 'border-b-[3px] border-b-[#EA580C] bg-[#1E3A8A] text-white'
                  : 'bg-white text-[#0A0A0A] hover:bg-[#F8F9FA] hover:text-[#1E3A8A]'
              }`}
            >
              {num}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-none border-r border-b border-[#D4D4D8] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0A0A0A] transition-colors duration-150 hover:bg-[#F8F9FA] hover:text-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
        >
          <span className="hidden sm:inline">BERIKUTNYA</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
