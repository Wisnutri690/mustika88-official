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
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-900/15 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1E3A8A]/70 hover:shadow-md">
      {/* Unobstructed photography frame: clean photo without overlay stickers */}
      <Link
        to={detailPath}
        className="relative block aspect-[16/10] w-full overflow-hidden border-b border-slate-900/10 bg-slate-100"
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
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        {/* Editorial index + status header bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 pb-3">
          <div className="min-w-0 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1E3A8A] tabular-nums">
            <span className="truncate">{vehicle.category}</span>
            <span className="mx-1.5 text-slate-300">/</span>
            <span className="text-slate-600">{vehicle.year}</span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {vehicle.isFeatured && (
              <span className="rounded-md border border-[#EA580C]/30 bg-orange-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#EA580C]">
                Unggulan
              </span>
            )}
            <StatusBadge status={vehicle.status} rounded="md" />
          </div>
        </div>

        {/* Unit display title in Space Grotesk */}
        <Link
          to={detailPath}
          className="font-editorial mt-3 block text-xl font-bold text-[#0F172A] transition-colors group-hover:text-[#1E3A8A] line-clamp-2 sm:text-[22px]"
        >
          {vehicle.name}
        </Link>

        <p className="mt-1.5 truncate text-xs font-medium text-slate-500">
          {vehicle.brand} — {vehicle.model}
          <span className="mx-1.5 text-slate-300">•</span>
          <span>{vehicle.condition === 'NEW' ? 'Unit Baru' : 'Unit Bekas'}</span>
        </p>

        {/* Crisp Swiss hairline spec strip */}
        <dl className="mt-4 grid grid-cols-2 divide-x divide-slate-900/10 border-y border-slate-900/10 text-xs">
          <div className="min-w-0 py-2.5 pr-3">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
              Transmisi
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-[#0F172A]">
              {vehicle.transmission || 'Standar'}
            </dd>
          </div>
          <div className="min-w-0 py-2.5 pl-3">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
              Bahan Bakar
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-[#0F172A]">
              {vehicle.fuelType || 'Diesel / Bensin'}
            </dd>
          </div>
        </dl>

        {vehicle.mileage !== null && vehicle.mileage !== undefined && (
          <div className="flex items-center justify-between border-b border-slate-900/10 py-2 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
              Odometer
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
              {vehicle.mileage.toLocaleString('id-ID')} km
            </span>
          </div>
        )}

        {/* Prominent JetBrains Mono price callout */}
        <div className="mt-4 flex items-baseline justify-between gap-2 rounded-lg border border-slate-900/10 border-l-[3px] border-l-[#EA580C] bg-[#F8FAFC] px-3 py-2.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Harga
          </span>
          <span className="truncate font-mono text-lg font-semibold tabular-nums tracking-tight text-[#0F172A]">
            {formatRupiah(vehicle.catalogPrice)}
          </span>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2.5 pt-4">
          <Link
            to={detailPath}
            className="inline-flex items-center justify-center rounded-lg border border-[#1E3A8A] bg-white px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#1E3A8A] transition-colors hover:bg-[#1E3A8A] hover:text-white"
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
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#166534]"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Tanya Unit</span>
          </button>
        </div>
      </div>
    </article>
  );
}
