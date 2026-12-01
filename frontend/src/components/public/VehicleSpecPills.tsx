import type { PublicVehicleItem } from '../../types/public';

export interface VehicleSpecPillsProps {
  vehicle: Pick<
    PublicVehicleItem,
    'condition' | 'transmission' | 'fuelType' | 'mileage' | 'engineCapacity'
  >;
}

interface SpecTagEntry {
  key: string;
  value: string;
  numeric?: boolean;
}

export function VehicleSpecPills({ vehicle }: VehicleSpecPillsProps) {
  const specs: SpecTagEntry[] = [
    {
      key: 'condition',
      value: vehicle.condition === 'NEW' ? 'BARU' : 'BEKAS',
    },
    {
      key: 'transmission',
      value: (vehicle.transmission?.trim() || 'MANUAL').toUpperCase(),
    },
    {
      key: 'fuel',
      value: (vehicle.fuelType?.trim() || 'SOLAR').toUpperCase(),
    },
  ];

  if (vehicle.engineCapacity?.trim()) {
    specs.push({
      key: 'engine',
      value: vehicle.engineCapacity.trim(),
      numeric: true,
    });
  }

  if (vehicle.mileage !== null && vehicle.mileage !== undefined) {
    specs.push({
      key: 'mileage',
      value: `${vehicle.mileage.toLocaleString('id-ID')} KM`,
      numeric: true,
    });
  }

  return (
    <ul
      aria-label="Spesifikasi utama unit"
      className="mt-3.5 flex flex-wrap items-center gap-1.5"
    >
      {specs.map((spec) => (
        <li
          key={spec.key}
          className={`inline-flex max-w-full items-center rounded-none border border-[#D4D4D8] bg-[#F8F9FA] px-2 py-1 font-mono text-[11px] font-medium tracking-wider text-[#0A0A0A] ${
            spec.numeric ? 'tabular-nums' : 'uppercase'
          }`}
        >
          <span className="truncate">{spec.value}</span>
        </li>
      ))}
    </ul>
  );
}
