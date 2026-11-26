import {
  Calendar,
  CarFront,
  Fuel,
  Gauge,
  MessageCircle,
  Settings2,
  Sparkles,
} from 'lucide-react';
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

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <Link
        to={detailPath}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100"
      >
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={vehicle.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
            <CarFront className="h-10 w-10" />
            <span className="text-xs font-medium text-slate-500">
              Foto Unit Segera Hadir
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={vehicle.status} />
            <StatusBadge
              status={vehicle.condition}
              label={vehicle.condition === 'NEW' ? 'Baru' : 'Bekas'}
            />
          </div>

          {vehicle.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50/95 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 shadow-sm">
              <Sparkles className="h-3 w-3 text-amber-600" />
              Unggulan
            </span>
          )}
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span className="truncate uppercase tracking-wide text-amber-700">
            {vehicle.category}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {vehicle.year}
          </span>
        </div>

        <Link
          to={detailPath}
          className="mt-1.5 block text-base font-bold leading-snug text-slate-900 transition-colors hover:text-amber-700 line-clamp-2"
        >
          {vehicle.name}
        </Link>

        <p className="mt-1 text-xs text-slate-500 truncate">
          {vehicle.brand} • {vehicle.model}
        </p>

        <div className="mt-3 text-lg font-extrabold tracking-tight text-slate-950">
          {formatRupiah(vehicle.catalogPrice)}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex min-w-0 items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{vehicle.transmission || 'Standar'}</span>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{vehicle.fuelType || 'Bensin/Solar'}</span>
          </div>
          {vehicle.mileage !== null && vehicle.mileage !== undefined && (
            <div className="col-span-2 flex min-w-0 items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">
                {vehicle.mileage.toLocaleString('id-ID')} km
              </span>
            </div>
          )}
        </div>

        <div className="mt-auto grid grid-cols-1 gap-2 pt-4 sm:grid-cols-2">
          <Link
            to={detailPath}
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
          >
            Lihat Detail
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
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Tanya Unit</span>
          </button>
        </div>
      </div>
    </article>
  );
}
