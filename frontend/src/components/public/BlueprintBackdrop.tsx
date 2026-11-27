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
 * Editorial hairline divider accented with Mustika 88 signature livery rule.
 */
export function FleetStripeDivider() {
  return (
    <div aria-hidden="true" className="flex h-px w-full overflow-hidden bg-slate-900/15">
      <div className="w-[74%] bg-[#1E3A8A]/75" />
      <div className="w-[14%] bg-fleet-stripes" />
      <div className="w-[12%] bg-[#EA580C]/85" />
    </div>
  );
}

/**
 * Full-bleed real commercial truck photography backdrop for the Hero section,
 * rendered with controlled transparency and a gentle light scrim preserving
 * Editorial Grotesk headline contrast.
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
        className="h-full w-full object-cover object-[72%_center] opacity-[0.22] sm:object-right sm:opacity-[0.20]"
      />

      {/* Light Scrim protecting editorial headline, search bar & action contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/30 lg:via-white/80 lg:to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#F8FAFC]/85 via-transparent to-white/60" />

      {/* Subtle Mustika 88 diagonal fleet highlight on far right edge */}
      <div className="absolute -right-10 top-0 h-full w-24 -skew-x-12 bg-[#1E3A8A]/[0.05] sm:w-36" />
      <div className="absolute right-8 top-0 h-full w-2 -skew-x-12 bg-[#EA580C]/15 sm:right-24 sm:w-3" />

      {/* Minimal showroom header tag & Space Grotesk architectural watermark */}
      <div className="absolute left-4 top-3 flex items-center gap-2 text-slate-900/40 sm:left-6 lg:left-8">
        <span className="h-2 w-2 border-l border-t border-[#EA580C]/65" />
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.22em]">
          MUSTIKA 88 // COMMERCIAL TRUCK SHOWROOM
        </span>
      </div>

      <div className="font-editorial absolute bottom-3 left-4 text-3xl font-bold uppercase text-[#1E3A8A]/[0.045] sm:left-8 sm:text-5xl lg:text-6xl">
        COMMERCIAL FLEET
      </div>
    </div>
  );
}

/**
 * Real commercial truck photography backdrop with controlled transparency (0.07-0.11)
 * and soft fade masks so Swiss Grid sections stay atmospheric and scannable.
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
      ? 'opacity-[0.065]'
      : variant === 'hero'
        ? 'opacity-[0.10]'
        : 'opacity-[0.09]';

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
      ? 'bg-gradient-to-l from-[#F8FAFC]/92 via-[#F8FAFC]/55 to-transparent'
      : position === 'full'
        ? 'bg-gradient-to-b from-white/80 via-transparent to-white/90'
        : 'bg-gradient-to-r from-[#F8FAFC]/92 via-[#F8FAFC]/55 to-transparent';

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
      <div className="absolute inset-0 bg-gradient-to-b from-white/75 via-transparent to-white/80" />

      {/* Thin hairline diagonal accent */}
      <div className="absolute -right-8 top-0 h-14 w-24 -skew-x-12 bg-fleet-stripes-subtle opacity-70 sm:h-16 sm:w-32" />

      {/* Corner editorial index reference */}
      <div className="absolute left-3 top-3 flex items-center gap-2 text-slate-900/35 sm:left-6 sm:top-4">
        <span className="h-2 w-2 border-l border-t border-[#EA580C]/55" />
        <span className="font-mono text-[9px] font-medium uppercase tracking-[0.2em] sm:text-[10px]">
          {tag}
        </span>
      </div>

      {/* Subtle Space Grotesk architectural watermark */}
      <div
        className={`font-editorial absolute ${watermarkPositionClass} text-2xl font-bold uppercase text-[#1E3A8A]/[0.045] sm:text-4xl lg:text-5xl`}
      >
        {watermarkText}
      </div>
    </div>
  );
}
