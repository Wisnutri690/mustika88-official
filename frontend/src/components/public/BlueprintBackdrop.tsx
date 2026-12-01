export type TruckPhotoBackdropVariant = 'hero' | 'cargo' | 'heavy';

interface BlueprintBackdropProps {
  variant?: TruckPhotoBackdropVariant;
  position?: 'right' | 'left' | 'full';
  tag?: string;
  watermarkText?: string;
  density?: 'standard' | 'footer';
}

export function FleetStripeDivider() {
  return (
    <div
      aria-hidden="true"
      className="flex h-px w-full overflow-hidden bg-[#D4D4D8]"
    >
      <div className="w-[85%] bg-[#D4D4D8]" />
      <div className="w-[15%] bg-[#EA580C]" />
    </div>
  );
}

export function HeroTruckBackdrop() {
  return null;
}

export function BlueprintBackdrop(_props: BlueprintBackdropProps) {
  return null;
}
