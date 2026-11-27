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

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1E3A8A]/70 hover:shadow-md">
      {/* Signature Mustika 88 Fleet Livery Top Rule */}
      <div aria-hidden="true" className="flex h-1 w-full shrink-0">
        <div className="w-[72%] bg-[#1E3A8A]" />
        <div className="w-[14%] bg-fleet-stripes" />
        <div className="w-[14%] bg-[#EA580C]" />
      </div>

      {/* Photography-first frame: minimal single top corner tag only */}
      <Link
        to={detailPath}
        className="relative block aspect-[16/10] w-full overflow-hidden border-b border-slate-200/80 bg-slate-100"
      >
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={vehicle.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#F1F5F9] text-slate-400">
            <CarFront className="h-10 w-10 text-slate-400" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Foto Unit Belum Tersedia
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <StatusBadge status={vehicle.status} rounded="md" />
          {vehicle.isFeatured && (
            <span className="rounded-md bg-[#EA580C] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white shadow-sm">
              UNGGULAN
            </span>
          )}
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider">
          <span className="truncate font-mono text-[#1E3A8A]">
            {vehicle.category}
          </span>
          <span className="shrink-0 font-mono tabular-nums text-slate-500">
            {vehicle.year} • {vehicle.condition === 'NEW' ? 'BARU' : 'BEKAS'}
          </span>
        </div>

        <Link
          to={detailPath}
          className="mt-1.5 block font-display text-xl font-bold uppercase leading-tight tracking-tight text-[#0F172A] transition-colors group-hover:text-[#1E3A8A] line-clamp-2"
        >
          {vehicle.name}
        </Link>

        <p className="mt-1 truncate text-xs font-medium text-slate-500">
          {vehicle.brand} — {vehicle.model}
        </p>

        <div className="my-3.5 rounded-r-lg border-l-[3px] border-[#EA580C] bg-[#F8FAFC] py-2 pl-3 pr-2.5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Harga Katalog
          </div>
          <div className="font-mono text-lg font-semibold tabular-nums tracking-tight text-[#0F172A]">
            {formatRupiah(vehicle.catalogPrice)}
          </div>
        </div>

        {/* Crisp 1px spec grid */}
        <dl className="grid grid-cols-2 divide-x divide-slate-200 border-y border-slate-200/80 text-xs">
          <div className="min-w-0 py-2 pr-2">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Transmisi
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-[#0F172A]">
              {vehicle.transmission || 'Standar'}
            </dd>
          </div>
          <div className="min-w-0 py-2 pl-3">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Bahan Bakar
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-[#0F172A]">
              {vehicle.fuelType || 'Diesel / Bensin'}
            </dd>
          </div>
        </dl>

        {vehicle.mileage !== null && vehicle.mileage !== undefined && (
          <div className="flex items-center justify-between border-b border-slate-200/80 py-1.5 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Odometer
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
              {vehicle.mileage.toLocaleString('id-ID')} km
            </span>
          </div>
        )}

        <div className="mt-auto grid grid-cols-2 gap-2.5 pt-4">
          <Link
            to={detailPath}
            className="inline-flex items-center justify-center rounded-lg border border-[#1E3A8A] bg-white px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#1E3A8A] transition-colors hover:bg-[#1E3A8A] hover:text-white"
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
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Tanya Unit</span>
          </button>
        </div>
      </div>
    </article>
  );
}
