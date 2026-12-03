import { CarFront, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import type { PublicLeadSource, PublicVehicleItem } from '../../types/public';
import { formatRupiah } from '../../utils/formatRupiah';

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

function resolveStatusBadge(status: PublicVehicleItem['status']): {
  label: string;
  className: string;
} {
  if (status === 'SOLD') {
    return {
      label: 'TERJUAL',
      className: 'bg-slate-900/90 text-white',
    };
  }
  if (status === 'BOOKING') {
    return {
      label: 'BOOKING',
      className: 'bg-amber-500/95 text-white',
    };
  }
  return {
    label: 'AVAILABLE',
    className: 'bg-emerald-600/95 text-white',
  };
}

export function PublicVehicleCard({
  vehicle,
  leadSource = 'WEBSITE_CATALOG',
}: PublicVehicleCardProps) {
  const { openWhatsappLead } = usePublicSettings();
  const detailPath = `/vehicles/${encodeURIComponent(vehicle.slug || vehicle.id)}`;
  const thumbnailUrl = resolvePrimaryThumbnail(vehicle);
  const isSold = vehicle.status === 'SOLD';
  const statusBadge = resolveStatusBadge(vehicle.status);

  return (
    <article
      className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-lg border transition-all duration-200 ${
        isSold
          ? 'border-slate-300/80 bg-[#F8FAFC] hover:border-slate-400'
          : 'border-slate-900/15 bg-white shadow-sm hover:-translate-y-0.5 hover:border-[#1E3A8A]/70 hover:shadow-md'
      }`}
    >
      <Link to={detailPath} className="flex min-w-0 flex-1 flex-col">
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-slate-900/10 bg-slate-100">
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
              className={`flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[#F1F5F9] p-2 text-center text-slate-400 ${
                isSold ? 'grayscale opacity-75' : ''
              }`}
            >
              <CarFront className="h-8 w-8 text-slate-400" />
              <span className="font-mono text-[10px] font-medium uppercase tracking-wide text-slate-500">
                Foto belum tersedia
              </span>
            </div>
          )}

          <span
            className={`absolute left-1.5 top-1.5 rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider shadow-sm sm:left-2 sm:top-2 sm:text-[10px] ${statusBadge.className}`}
          >
            {statusBadge.label}
          </span>

          {vehicle.isFeatured && !isSold && (
            <span className="absolute right-1.5 top-1.5 rounded-sm bg-[#EA580C] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white shadow-sm sm:right-2 sm:top-2 sm:text-[10px]">
              Unggulan
            </span>
          )}

          {isSold && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0F172A]/25 p-2">
              <span className="-rotate-6 rounded-sm border border-white/90 bg-[#0F172A]/90 px-2.5 py-0.5 font-display text-xs font-black uppercase tracking-[0.2em] text-white shadow-md sm:px-3.5 sm:py-1 sm:text-sm">
                TERJUAL
              </span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col p-2.5 sm:p-3">
          <p
            className={`truncate font-mono text-[10px] font-semibold uppercase tracking-wide tabular-nums sm:text-[11px] ${
              isSold ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <span>{vehicle.category}</span>
            <span className="mx-1 text-slate-300">•</span>
            <span>{vehicle.year}</span>
          </p>

          <h3
            className={`mt-1 line-clamp-2 font-display text-[13px] font-extrabold leading-snug tracking-tight transition-colors sm:text-[15px] ${
              isSold
                ? 'text-slate-500 group-hover:text-slate-700'
                : 'text-slate-900 group-hover:text-[#1E3A8A]'
            }`}
          >
            {vehicle.name}
          </h3>

          <div className="mt-auto pt-2">
            <div
              className={`truncate font-mono text-sm font-bold tabular-nums tracking-tight sm:text-base ${
                isSold
                  ? 'text-slate-400 line-through decoration-slate-400/70'
                  : 'text-[#1E3A8A]'
              }`}
            >
              {formatRupiah(vehicle.catalogPrice)}
            </div>
          </div>
        </div>
      </Link>

      <div className="px-2.5 pb-2.5 sm:px-3 sm:pb-3">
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
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#15803D] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#166534] sm:text-xs"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{isSold ? 'Unit Serupa' : 'Tanya WA'}</span>
        </button>
      </div>
    </article>
  );
}
