import { useState } from 'react';
import type { MonthlyAnalyticsPoint } from '../../types/dashboard';

export interface MonthlyAnalyticsChartProps {
  data: MonthlyAnalyticsPoint[];
}

function computeNiceMaxTick(maxValue: number): number {
  if (maxValue <= 4) {
    return 4;
  }
  const step = Math.ceil(maxValue / 4);
  return step * 4;
}

export function MonthlyAnalyticsChart({ data }: MonthlyAnalyticsChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const rawMax = data.reduce(
    (acc, item) => Math.max(acc, item.leadVolume, item.completedSales),
    0
  );
  const maxTick = computeNiceMaxTick(rawMax);
  const tickValues = [0, maxTick * 0.25, maxTick * 0.5, maxTick * 0.75, maxTick];

  const totalLeads6Months = data.reduce((sum, item) => sum + item.leadVolume, 0);
  const totalSales6Months = data.reduce((sum, item) => sum + item.completedSales, 0);

  const svgWidth = 620;
  const svgHeight = 260;
  const padTop = 24;
  const padRight = 18;
  const padBottom = 38;
  const padLeft = 40;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;
  const groupCount = Math.max(data.length, 1);
  const groupWidth = plotWidth / groupCount;
  const barWidth = Math.min(24, Math.max(14, groupWidth * 0.24));
  const barGap = 6;

  const hoveredItem = hoveredIndex !== null ? data[hoveredIndex] ?? null : null;

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Analitik 6 Bulan (WIB): Leads vs Penjualan
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Perbandingan volume lead WhatsApp masuk dengan transaksi COMPLETED per bulan WIB
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs sm:gap-4">
          <div className="flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-900" />
            <span>Lead Volume ({totalLeads6Months})</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand-accent" />
            <span>Completed Sales ({totalSales6Months})</span>
          </div>
        </div>
      </div>

      <div className="relative mt-5 flex-1">
        {hoveredItem && hoveredIndex !== null && (
          <div className="pointer-events-none absolute right-2 top-0 z-10 rounded-lg border border-slate-200 bg-slate-900 px-3 py-2 text-xs text-white shadow-lg">
            <div className="font-semibold text-amber-300">
              {hoveredItem.label} ({hoveredItem.month})
            </div>
            <div className="mt-1 flex items-center justify-between gap-4">
              <span className="text-slate-300">Lead Volume:</span>
              <span className="font-bold">{hoveredItem.leadVolume}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-300">Completed Sales:</span>
              <span className="font-bold">{hoveredItem.completedSales}</span>
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-[260px] w-full overflow-visible"
          role="img"
          aria-label="Grafik 6 bulan Lead Volume vs Completed Sales"
        >
          {tickValues.map((tick) => {
            const ratio = tick / maxTick;
            const y = padTop + plotHeight - ratio * plotHeight;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke={tick === 0 ? '#CBD5E1' : '#E2E8F0'}
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[11px] font-medium"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          {data.map((point, index) => {
            const centerX = padLeft + groupWidth * index + groupWidth / 2;
            const leadHeight = (point.leadVolume / maxTick) * plotHeight;
            const salesHeight = (point.completedSales / maxTick) * plotHeight;

            const leadX = centerX - barWidth - barGap / 2;
            const salesX = centerX + barGap / 2;
            const leadY = padTop + plotHeight - leadHeight;
            const salesY = padTop + plotHeight - salesHeight;
            const isHovered = hoveredIndex === index;

            return (
              <g
                key={point.month}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + groupWidth * index + 4}
                  y={padTop}
                  width={Math.max(groupWidth - 8, 10)}
                  height={plotHeight}
                  rx={6}
                  fill={isHovered ? '#F8FAFC' : 'transparent'}
                />

                <rect
                  x={leadX}
                  y={leadY}
                  width={barWidth}
                  height={Math.max(leadHeight, point.leadVolume > 0 ? 3 : 0)}
                  rx={4}
                  fill={isHovered ? '#1E293B' : '#0F172A'}
                />
                {point.leadVolume > 0 && (
                  <text
                    x={leadX + barWidth / 2}
                    y={leadY - 5}
                    textAnchor="middle"
                    className="fill-slate-700 text-[10px] font-semibold"
                  >
                    {point.leadVolume}
                  </text>
                )}

                <rect
                  x={salesX}
                  y={salesY}
                  width={barWidth}
                  height={Math.max(salesHeight, point.completedSales > 0 ? 3 : 0)}
                  rx={4}
                  fill={isHovered ? '#92400E' : '#B45309'}
                />
                {point.completedSales > 0 && (
                  <text
                    x={salesX + barWidth / 2}
                    y={salesY - 5}
                    textAnchor="middle"
                    className="fill-amber-800 text-[10px] font-semibold"
                  >
                    {point.completedSales}
                  </text>
                )}

                <text
                  x={centerX}
                  y={svgHeight - 12}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    isHovered ? 'fill-slate-900 font-bold' : 'fill-slate-500 font-medium'
                  }`}
                >
                  {point.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
