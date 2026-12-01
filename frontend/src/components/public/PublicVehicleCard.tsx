import { useState } from 'react';
import { CarFront, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePublicSettings } from '../../contexts/PublicSettingsContext';
import type { PublicLeadSource, PublicVehicleItem } from '../../types/public';
import { formatRupiah } from '../../utils/formatRupiah';
import { VehicleAvailabilityBadge } from './VehicleAvailabilityBadge';
import { VehicleSpecPills } from './VehicleSpecPills';

export interface PublicVehicleCardProps {
  vehicle: PublicVehicleItem;
  leadSource?: PublicLeadSource;
}

export function resolvePrimaryVehicleImage(
  vehicle: PublicVehicleItem,
): string | null {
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
  const [imageFailed, setImageFailed] = useState(false);

  const detailPath = `/vehicles/${encodeURIComponent(vehicle.slug || vehicle.id)}`;
  const thumbnailUrl = resolvePrimaryVehicleImage(vehicle);
  const showImage = Boolean(thumbnailUrl) && !imageFailed;
  const isSold = vehicle.status === 'SOLD';

  return (
    <article className="group flex h-full min-w-0 flex-col rounded-none border-r border-b border-[#D4D4D8] bg-white text-[#0A0A0A] transition-colors duration-150 hover:bg-[#FAFAFA] motion-reduce:transition-none">
      <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-2.5">
        <div className="min-w-0 truncate font-mono text-[11px] font-semibold uppercase tracking-[0.12em] tabular-nums text-[#52525B]">
          <span className="text-[#1E3A8A]">{vehicle.category}</span>
          <span className="mx-1.5 text-[#D4D4D8]">/</span>
          <span>{vehicle.year}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {vehicle.isFeatured && !isSold && (
            <span className="rounded-none border border-[#0A0A0A] bg-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
              SOROTAN
            </span>
          )}
          <VehicleAvailabilityBadge status={vehicle.status} />
        </div>
      </div>

      <Link
        to={detailPath}
        aria-label={`Lihat detail ${vehicle.name}`}
        className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-none border-b border-[#E5E7EB] bg-[#F8F9FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A]"
      >
        {showImage && thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={vehicle.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className={`h-full w-full object-contain p-2 transition-opacity duration-150 motion-reduce:transition-none ${
              isSold ? 'opacity-60 grayscale' : 'group-hover:opacity-95'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-[#52525B]">
            <CarFront
              className="h-9 w-9 text-[#A1A1AA]"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#52525B]">
              FOTO BELUM TERSEDIA
            </span>
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <p className="truncate font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#52525B]">
          {vehicle.brand} — {vehicle.model}
        </p>

        <h3 className="mt-1">
          <Link
            to={detailPath}
            className="font-display line-clamp-2 text-xl font-extrabold leading-tight tracking-tight text-[#0A0A0A] transition-colors duration-150 group-hover:text-[#1E3A8A] focus-visible:outline-none focus-visible:underline motion-reduce:transition-none sm:text-[1.35rem]"
          >
            {vehicle.name}
          </Link>
        </h3>

        <VehicleSpecPills vehicle={vehicle} />

        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-3 border-t border-[#E5E7EB] pt-3.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#52525B]">
              {isSold ? 'HARGA TERAKHIR' : 'HARGA KATALOG'}
            </span>
            <span
              className={`truncate font-mono text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${
                isSold ? 'text-[#52525B] line-through' : 'text-[#0A0A0A]'
              }`}
            >
              {formatRupiah(vehicle.catalogPrice)}
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-12 rounded-none border border-[#0A0A0A]">
            <Link
              to={detailPath}
              className="col-span-5 inline-flex min-h-[42px] items-center justify-center rounded-none border-r border-[#0A0A0A] bg-[#1E3A8A] px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#172E6E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white motion-reduce:transition-none"
            >
              DETAIL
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
              className="col-span-7 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-none bg-[#EA580C] px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-white transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A0A0A] motion-reduce:transition-none"
            >
              <MessageCircle
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{isSold ? 'UNIT SERUPA' : 'TANYA UNIT'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function PublicVehicleCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat daftar stok unit"
      className="grid grid-cols-1 border-t border-l border-[#D4D4D8] bg-white sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col rounded-none border-r border-b border-[#D4D4D8] bg-white"
        >
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-2.5">
            <div className="h-3.5 w-28 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
            <div className="h-5 w-16 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
          </div>
          <div className="aspect-[4/3] w-full animate-pulse border-b border-[#E5E7EB] bg-[#F3F4F6] motion-reduce:animate-none" />
          <div className="flex flex-1 flex-col p-4 sm:p-5">
            <div className="h-3 w-24 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
            <div className="mt-2 h-6 w-4/5 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
            <div className="mt-4 flex flex-wrap gap-1.5">
              <div className="h-6 w-16 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
              <div className="h-6 w-16 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
              <div className="h-6 w-16 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
            </div>
            <div className="mt-6 border-t border-[#E5E7EB] pt-3.5">
              <div className="flex justify-between">
                <div className="h-3 w-20 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
                <div className="h-6 w-36 animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
              </div>
              <div className="mt-3.5 h-10 w-full animate-pulse rounded-none bg-[#E5E7EB] motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
