export type TruckPhotoBackdropVariant = 'hero' | 'cargo' | 'heavy';

const TRUCK_PHOTO_SRC_MAP: Record<TruckPhotoBackdropVariant, string> = {
  hero: '/images/backgrounds/hero-truck.jpg',
  cargo: '/images/backgrounds/fleet-cargo.jpg',
  heavy: '/images/backgrounds/fleet-heavy.jpg',
};

interface BlueprintBackdropProps {
  variant?: TruckPhotoBackdropVariant;
  position?: 'right' | 'left' | 'full';
  tag?: string;
  watermarkText?: string;
  density?: 'standard' | 'footer';
}

/**
 * Diagonal fleet livery stripe divider rule for section transitions and headers.
 */
export function FleetStripeDivider() {
  return (
    <div aria-hidden="true" className="flex h-1 w-full overflow-hidden border-y border-slate-200/80">
      <div className="w-[74%] bg-[#1E3A8A]" />
      <div className="w-[14%] bg-fleet-stripes" />
      <div className="w-[12%] bg-[#EA580C]" />
    </div>
  );
}

/**
 * Full-bleed real commercial truck photography backdrop for the Hero section,
 * rendered with controlled transparency (opacity-15 to opacity-25), diagonal
 * Mustika 88 fleet stripes, and a gentle light scrim preserving headline contrast.
 */
export function HeroTruckBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden bg-white"
    >
      {/* Real Commercial Truck Showroom Photograph */}
      <img
        src={TRUCK_PHOTO_SRC_MAP.hero}
        alt=""
        className="h-full w-full object-cover object-[72%_center] opacity-25 sm:object-right sm:opacity-[0.23]"
      />

      {/* Light Scrim protecting editorial headline, search bar & action contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/25 lg:via-white/75 lg:to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#F8FAFC]/85 via-transparent to-white/55" />

      {/* Subtle Mustika 88 diagonal fleet stripe highlight on far right edge */}
      <div className="absolute -right-10 top-0 h-full w-24 -skew-x-12 bg-[#1E3A8A]/[0.06] sm:w-36" />
      <div className="absolute right-8 top-0 h-full w-2.5 -skew-x-12 bg-[#EA580C]/20 sm:right-24 sm:w-3.5" />

      {/* Minimal showroom header tag & Chakra Petch stencil */}
      <div className="absolute left-4 top-3 flex items-center gap-2 text-[#1E3A8A]/45 sm:left-6 lg:left-8">
        <span className="h-2.5 w-2.5 border-l-2 border-t-2 border-[#EA580C]/65" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em]">
          MUSTIKA 88 // COMMERCIAL TRUCK SHOWROOM
        </span>
      </div>

      <div className="absolute bottom-3 left-4 font-display text-2xl font-bold uppercase tracking-[0.16em] text-[#1E3A8A]/[0.06] sm:left-8 sm:text-4xl lg:text-5xl">
        COMMERCIAL FLEET
      </div>
    </div>
  );
}

/**
 * Real commercial truck photography backdrop with controlled transparency (0.07-0.12)
 * and soft radial/linear fade masks so scrolled sections stay atmospheric and readable.
 */
export function BlueprintBackdrop({
  variant = 'cargo',
  position = 'right',
  tag = 'MUSTIKA 88 // FLEET SHOWROOM',
  watermarkText = 'MUSTIKA 88',
  density = 'standard',
}: BlueprintBackdropProps) {
  const photoSrc = TRUCK_PHOTO_SRC_MAP[variant];
  const opacityClass =
    density === 'footer'
      ? 'opacity-[0.075]'
      : variant === 'hero'
        ? 'opacity-[0.11]'
        : 'opacity-[0.10]';

  const objectPositionClass =
    position === 'left'
      ? 'object-[28%_center] sm:object-left'
      : position === 'full'
        ? 'object-center'
        : 'object-[72%_center] sm:object-right';

  const watermarkPositionClass =
    position === 'left'
      ? 'bottom-3 right-3 sm:right-8'
      : 'bottom-3 left-3 sm:left-8';

  const fadeDirectionClass =
    position === 'left'
      ? 'bg-gradient-to-l from-[#F8FAFC]/90 via-[#F8FAFC]/45 to-transparent'
      : position === 'full'
        ? 'bg-gradient-to-b from-white/75 via-transparent to-white/85'
        : 'bg-gradient-to-r from-[#F8FAFC]/90 via-[#F8FAFC]/45 to-transparent';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* Real Commercial Truck Photo Layer */}
      <img
        src={photoSrc}
        alt=""
        loading="lazy"
        className={`h-full w-full object-cover ${objectPositionClass} ${opacityClass}`}
      />

      {/* Soft Edge Fade Masks */}
      <div className={`absolute inset-0 ${fadeDirectionClass}`} />
      <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-transparent to-white/75" />

      {/* Thin diagonal fleet stripe corner detail */}
      <div className="absolute -right-8 top-0 h-14 w-24 -skew-x-12 bg-fleet-stripes-subtle opacity-80 sm:h-16 sm:w-32" />

      {/* Corner reference label */}
      <div className="absolute left-3 top-3 flex items-center gap-2 text-[#1E3A8A]/40 sm:left-6 sm:top-4">
        <span className="h-2 w-2 border-l-2 border-t-2 border-[#EA580C]/55" />
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] sm:text-[10px]">
          {tag}
        </span>
      </div>

      {/* Subtle Chakra Petch typography watermark */}
      <div
        className={`absolute ${watermarkPositionClass} font-display text-2xl font-bold uppercase tracking-[0.18em] text-[#1E3A8A]/[0.055] sm:text-4xl lg:text-5xl`}
      >
        {watermarkText}
      </div>
    </div>
  );
}
