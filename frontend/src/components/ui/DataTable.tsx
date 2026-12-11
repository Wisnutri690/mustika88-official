import type { ReactNode } from 'react';
import { EmptyState } from './EmptyState';
import { ErrorAlert } from './ErrorAlert';
import { LoadingState } from './LoadingState';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  widthClass?: string;
  render: (row: T, index: number) => ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  keyExtractor: (row: T, index: number) => string;
  renderMobileCard?: (row: T, index: number) => ReactNode;
  mobileListClassName?: string;
  loading?: boolean;
  loadingMessage?: string;
  error?: string | null;
  errorCode?: string;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  onRowClick?: (row: T) => void;
}

const ALIGN_CLASS_MAP: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  renderMobileCard,
  mobileListClassName,
  loading = false,
  loadingMessage = 'Memuat data tabel...',
  error = null,
  errorCode,
  onRetry,
  emptyTitle = 'Belum ada data',
  emptyDescription,
  emptyAction,
  onRowClick,
}: DataTableProps<T>) {
  if (loading) {
    return <LoadingState variant="table" message={loadingMessage} />;
  }

  if (error) {
    return <ErrorAlert message={error} code={errorCode} onRetry={onRetry} />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  const desktopTable = (
    <div
      className={`${
        renderMobileCard ? 'hidden md:block ' : ''
      }w-full overflow-hidden rounded-md border border-[#E2E8F0] bg-white`}
    >
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600 whitespace-nowrap ${
                    ALIGN_CLASS_MAP[col.align ?? 'left']
                  } ${col.widthClass ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm text-[#334155]">
            {data.map((row, rowIndex) => (
              <tr
                key={keyExtractor(row, rowIndex)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={
                  onRowClick
                    ? 'cursor-pointer transition-colors hover:bg-[#F8FAFC]'
                    : 'transition-colors hover:bg-[#F8FAFC]/80'
                }
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3.5 align-middle ${
                      ALIGN_CLASS_MAP[col.align ?? 'left']
                    } ${col.widthClass ?? ''}`}
                  >
                    {col.render(row, rowIndex)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (!renderMobileCard) {
    return desktopTable;
  }

  return (
    <>
      <div
        className={`block space-y-2.5 md:hidden ${mobileListClassName ?? ''}`}
      >
        {data.map((row, rowIndex) => (
          <article
            key={keyExtractor(row, rowIndex)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={`w-full overflow-hidden rounded-md border border-[#E2E8F0] bg-white p-3.5 transition-colors ${
              onRowClick ? 'cursor-pointer active:bg-[#F8FAFC]' : ''
            }`}
          >
            {renderMobileCard(row, rowIndex)}
          </article>
        ))}
      </div>
      {desktopTable}
    </>
  );
}
