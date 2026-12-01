import type { PublicVehicleStatus } from '../../types/public';

export interface VehicleAvailabilityBadgeProps {
  status: PublicVehicleStatus | string;
  size?: 'sm' | 'md';
  inverted?: boolean;
}

interface AvailabilityVisualConfig {
  label: string;
  lightClass: string;
  darkClass: string;
  indicatorClass: string;
}

const AVAILABILITY_CONFIG: Record<string, AvailabilityVisualConfig> = {
  AVAILABLE: {
    label: 'READY',
    lightClass: 'border-[#1E3A8A] bg-[#1E3A8A] text-white',
    darkClass: 'border-white bg-white text-[#0A0A0A]',
    indicatorClass: 'bg-[#EA580C]',
  },
  BOOKING: {
    label: 'BOOKED',
    lightClass: 'border-[#EA580C] bg-[#EA580C] text-white',
    darkClass: 'border-[#EA580C] bg-[#EA580C] text-white',
    indicatorClass: 'bg-white',
  },
  SOLD: {
    label: 'TERJUAL',
    lightClass: 'border-[#0A0A0A] bg-[#0A0A0A] text-white',
    darkClass: 'border-[#52525B] bg-[#141414] text-[#A1A1AA]',
    indicatorClass: 'bg-[#71717A]',
  },
};

export function VehicleAvailabilityBadge({
  status,
  size = 'sm',
  inverted = false,
}: VehicleAvailabilityBadgeProps) {
  const normalized = status?.toUpperCase() ?? '';
  const config = AVAILABILITY_CONFIG[normalized] ?? {
    label: (status || 'STATUS').toUpperCase(),
    lightClass: 'border-[#D4D4D8] bg-[#F8F9FA] text-[#0A0A0A]',
    darkClass: 'border-[#3F3F46] bg-[#141414] text-white',
    indicatorClass: 'bg-[#52525B]',
  };

  const sizeClass =
    size === 'md'
      ? 'gap-1.5 px-2.5 py-1 text-[11px]'
      : 'gap-1.5 px-2 py-0.5 text-[10px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-none border font-mono font-semibold uppercase tracking-[0.12em] whitespace-nowrap ${sizeClass} ${
        inverted ? config.darkClass : config.lightClass
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-none ${config.indicatorClass}`}
      />
      <span>{config.label}</span>
    </span>
  );
}
