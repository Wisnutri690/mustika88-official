import { CarFront, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import type { PublicLeadSource, PublicVehicleItem } from '../../types/public';
import { formatRupiah } from '../../utils/formatRupiah';
import { StatusBadge } from '../ui/StatusBadge';

export interface PublicVehicleCardProps {
  vehicle: PublicVehicleItem;
  leadSource?: PublicLeadSource;
}

function resolvePrimaryThumbnail(vehicle: PublicVehicleItem): string | null {
  if (vehicle.primaryImageUrl) {
    return vehicle.primaryImageUrl;
  }

  if (vehicle.media && vehicle.media.length > 0) {
    const primaryImage = vehicle.media.find(
      (item) => item.type === 'IMAGE' && item.isPrimary,
    );
    if (primaryImage) {
      return primaryImage.url;
    }
    const firstImage = vehicle.media.find((item) => item.type === 'IMAGE');
    if (firstImage) {
      return firstImage.url;
    }
  }

  return null;
}

export function PublicVehicleCard({
  vehicle,
  leadSource = 'WEBSITE_CATALOG',
}: PublicVehicleCardProps) {
  const { openWhatsappLead } = usePublicSettings();
  const detailPath = `/vehicles/${encodeURIComponent(vehicle.slug || vehicle.id)}`;
  const thumbnailUrl = resolvePrimaryThumbnail(vehicle);
  const isSold = vehicle.status === 'SOLD';

  return (
    <article
      className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border transition-all duration-200 ${
        isSold
          ? 'border-slate-300/80 bg-[#F8FAFC] hover:border-slate-400'
          : 'border-slate-900/15 bg-white shadow-sm hover:-translate-y-0.5 hover:border-[#1E3A8A]/70 hover:shadow-md'
      }`}
    >
      <Link
        to={detailPath}
        className="relative block aspect-[16/10] w-full overflow-hidden border-b border-slate-900/10 bg-slate-100"
      >
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={vehicle.name}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-300 ${
              isSold
                ? 'grayscale blur-[1.5px] opacity-75'
                : 'group-hover:scale-[1.03]'
            }`}
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-[#F1F5F9] text-slate-400 ${
              isSold ? 'grayscale opacity-75' : ''
            }`}
          >
            <CarFront className="h-10 w-10 text-slate-400" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Foto Unit Belum Tersedia
            </span>
          </div>
        )}

        {isSold && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0F172A]/25 p-3">
            <span className="-rotate-6 rounded-sm border-2 border-white/90 bg-[#0F172A]/90 px-4 py-1.5 font-display text-lg font-black uppercase tracking-[0.22em] text-white shadow-md">
              TERJUAL
            </span>
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 pb-3">
          <div
            className={`min-w-0 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] tabular-nums ${
              isSold ? 'text-slate-400' : 'text-[#1E3A8A]'
            }`}
          >
            <span className="truncate">{vehicle.category}</span>
            <span className="mx-1.5 text-slate-300">/</span>
            <span className={isSold ? 'text-slate-400' : 'text-slate-600'}>
              {vehicle.year}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {vehicle.isFeatured && !isSold && (
              <span className="rounded-md border border-[#EA580C]/30 bg-orange-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#EA580C]">
                Unggulan
              </span>
            )}
            <StatusBadge
              status={vehicle.status}
              label={isSold ? 'TERJUAL' : undefined}
              rounded="md"
            />
          </div>
        </div>

        <Link
          to={detailPath}
          className={`font-editorial mt-3 block text-xl font-bold transition-colors line-clamp-2 sm:text-[22px] ${
            isSold
              ? 'text-slate-500 group-hover:text-slate-700'
              : 'text-[#0F172A] group-hover:text-[#1E3A8A]'
          }`}
        >
          {vehicle.name}
        </Link>

        <p
          className={`mt-1.5 truncate text-xs font-medium ${
            isSold ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {vehicle.brand} — {vehicle.model}
          <span className="mx-1.5 text-slate-300">•</span>
          <span>{vehicle.condition === 'NEW' ? 'Unit Baru' : 'Unit Bekas'}</span>
        </p>

        <dl className="mt-4 grid grid-cols-2 divide-x divide-slate-900/10 border-y border-slate-900/10 text-xs">
          <div className="min-w-0 py-2.5 pr-3">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              Transmisi
            </dt>
            <dd
              className={`mt-0.5 truncate font-semibold ${
                isSold ? 'text-slate-500' : 'text-[#0F172A]'
              }`}
            >
              {vehicle.transmission || 'Standar'}
            </dd>
          </div>
          <div className="min-w-0 py-2.5 pl-3">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              Bahan Bakar
            </dt>
            <dd
              className={`mt-0.5 truncate font-semibold ${
                isSold ? 'text-slate-500' : 'text-[#0F172A]'
              }`}
            >
              {vehicle.fuelType || 'Diesel'}
            </dd>
          </div>
        </dl>

        {vehicle.mileage !== null && vehicle.mileage !== undefined && (
          <div className="flex items-center justify-between border-b border-slate-900/10 py-2 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              Odometer
            </span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                isSold ? 'text-slate-500' : 'text-[#0F172A]'
              }`}
            >
              {vehicle.mileage.toLocaleString('id-ID')} km
            </span>
          </div>
        )}

        <div
          className={`mt-4 flex items-baseline justify-between gap-2 rounded-lg border border-l-[3px] px-3 py-2.5 ${
            isSold
              ? 'border-slate-200 border-l-slate-400 bg-slate-100/80'
              : 'border-slate-900/10 border-l-[#EA580C] bg-[#F8FAFC]'
          }`}
        >
          <span
            className={`font-mono text-[10px] font-semibold uppercase tracking-[0.16em] ${
              isSold ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {isSold ? 'Terjual' : 'Harga'}
          </span>
          <span
            className={`truncate font-mono text-lg font-semibold tabular-nums tracking-tight ${
              isSold
                ? 'text-slate-400 line-through decoration-slate-400/70'
                : 'text-[#0F172A]'
            }`}
          >
            {formatRupiah(vehicle.catalogPrice)}
          </span>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2.5 pt-4">
          <Link
            to={detailPath}
            className={`inline-flex items-center justify-center rounded-lg border px-3 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
              isSold
                ? 'border-slate-300 bg-white text-slate-600 hover:border-slate-500 hover:bg-slate-100 hover:text-[#0F172A]'
                : 'border-[#1E3A8A] bg-white text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white'
            }`}
          >
            {isSold ? 'Lihat Arsip' : 'Cek Detail'}
          </Link>
          <button
            type="button"
            onClick={() =>
              openWhatsappLead({
                vehicleId: vehicle.id,
                vehicleName: vehicle.name,
                vehicleCatalogPrice: vehicle.catalogPrice,
                vehicleStatus: vehicle.status,
                vehicleImageUrl: thumbnailUrl,
                leadSource,
              })
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{isSold ? 'Unit Serupa' : 'Tanya Unit'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
