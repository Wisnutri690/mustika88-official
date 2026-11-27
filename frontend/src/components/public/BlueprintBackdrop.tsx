export type TruckBackdropVariant = 'dump-truck' | 'cargo-box' | 'tractor-head';

interface BlueprintBackdropProps {
  position?: 'bottom-right' | 'top-right' | 'bottom-left';
  tag?: string;
  watermarkText?: string;
  variant?: TruckBackdropVariant;
  showTruck?: boolean;
  density?: 'standard' | 'footer';
}

interface TruckCadSvgProps {
  variant: TruckBackdropVariant;
  className: string;
}

function TruckCadSvg({ variant, className }: TruckCadSvgProps) {
  if (variant === 'dump-truck') {
    return (
      <svg
        viewBox="0 0 380 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        {/* CAD Baseline & Wheelbase Markers */}
        <line
          x1="12"
          y1="134"
          x2="366"
          y2="134"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="5 4"
        />
        <line x1="12" y1="128" x2="12" y2="140" stroke="currentColor" strokeWidth="1.2" />
        <line x1="366" y1="128" x2="366" y2="140" stroke="currentColor" strokeWidth="1.2" />

        {/* Heavy Dump Bed (slightly angled/ribbed industrial steel box) */}
        <path
          d="M22 30H236L228 96H28L16 58L22 30Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="miter"
        />
        {/* Canopy Over-Cab Shield */}
        <path
          d="M210 30H264L254 20H210V30Z"
          fill="#EA580C"
          fillOpacity="0.4"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        {/* Vertical Reinforcement Ribs */}
        <line x1="68" y1="30" x2="68" y2="96" stroke="currentColor" strokeWidth="1.4" />
        <line x1="114" y1="30" x2="114" y2="96" stroke="currentColor" strokeWidth="1.4" />
        <line x1="160" y1="30" x2="160" y2="96" stroke="currentColor" strokeWidth="1.4" />
        <line x1="206" y1="30" x2="206" y2="96" stroke="currentColor" strokeWidth="1.4" />
        {/* Orange Safety Fleet Stripe along Dump Body */}
        <line x1="24" y1="78" x2="228" y2="78" stroke="#EA580C" strokeWidth="3" strokeOpacity="0.85" />

        {/* Hydraulic Lift Cylinder */}
        <line x1="232" y1="96" x2="210" y2="54" stroke="#EA580C" strokeWidth="3.5" strokeOpacity="0.8" />

        {/* Heavy Ladder Frame Chassis */}
        <rect
          x="22"
          y="96"
          width="326"
          height="11"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.8"
        />

        {/* Heavy Commercial Cab */}
        <path
          d="M244 96V38H304L342 64V96H244Z"
          fill="currentColor"
          fillOpacity="0.24"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="miter"
        />
        <path
          d="M282 46H302L328 64H282V46Z"
          fill="#FFFFFF"
          fillOpacity="0.45"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <line x1="270" y1="42" x2="270" y2="96" stroke="currentColor" strokeWidth="1.2" />
        {/* Side Mirror & Grille */}
        <rect x="272" y="50" width="6" height="14" stroke="currentColor" strokeWidth="1.2" />
        <line x1="330" y1="74" x2="342" y2="74" stroke="currentColor" strokeWidth="1.6" />
        <line x1="330" y1="81" x2="342" y2="81" stroke="#EA580C" strokeWidth="2" />

        {/* Dual Rear Axle Wheels */}
        <circle cx="82" cy="112" r="18" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="82" cy="112" r="8" stroke="#EA580C" strokeWidth="2" />
        <circle cx="130" cy="112" r="18" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="130" cy="112" r="8" stroke="#EA580C" strokeWidth="2" />

        {/* Front Steer Wheel */}
        <circle cx="302" cy="112" r="18" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="302" cy="112" r="8" stroke="#EA580C" strokeWidth="2" />
      </svg>
    );
  }

  if (variant === 'tractor-head') {
    return (
      <svg
        viewBox="0 0 380 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <line
          x1="14"
          y1="134"
          x2="366"
          y2="134"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="5 4"
        />
        {/* Fifth-Wheel Trailer Deck & Container Stub */}
        <rect
          x="18"
          y="22"
          width="174"
          height="70"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <line x1="18" y1="36" x2="192" y2="36" stroke="#EA580C" strokeWidth="2.5" strokeOpacity="0.8" />
        <line x1="62" y1="22" x2="62" y2="92" stroke="currentColor" strokeWidth="1" />
        <line x1="106" y1="22" x2="106" y2="92" stroke="currentColor" strokeWidth="1" />
        <line x1="150" y1="22" x2="150" y2="92" stroke="currentColor" strokeWidth="1" />

        {/* Tractor Head Aero Fairing & High-Roof Cab */}
        <path
          d="M210 96V24H290L342 62V96H210Z"
          fill="currentColor"
          fillOpacity="0.24"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="miter"
        />
        {/* Exhaust Stack & Aero Accent */}
        <rect x="200" y="20" width="6" height="72" stroke="currentColor" strokeWidth="1.4" />
        <path d="M214 78H336" stroke="#EA580C" strokeWidth="3" strokeOpacity="0.85" />
        <path
          d="M268 42H292L326 62H268V42Z"
          fill="#FFFFFF"
          fillOpacity="0.45"
          stroke="currentColor"
          strokeWidth="1.5"
        />

        {/* Heavy Long Chassis */}
        <rect
          x="18"
          y="92"
          width="332"
          height="13"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="1.8"
        />

        {/* Tandem Trailer + Drive + Steer Wheels */}
        <circle cx="64" cy="112" r="17" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="64" cy="112" r="7" stroke="#EA580C" strokeWidth="1.8" />
        <circle cx="106" cy="112" r="17" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="106" cy="112" r="7" stroke="#EA580C" strokeWidth="1.8" />
        <circle cx="232" cy="112" r="17" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="232" cy="112" r="7" stroke="#EA580C" strokeWidth="1.8" />
        <circle cx="312" cy="112" r="17" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="312" cy="112" r="7" stroke="#EA580C" strokeWidth="1.8" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 380 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Baseline chassis dimension track */}
      <line
        x1="12"
        y1="132"
        x2="366"
        y2="132"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <line x1="12" y1="126" x2="12" y2="138" stroke="currentColor" strokeWidth="1.2" />
      <line x1="366" y1="126" x2="366" y2="138" stroke="currentColor" strokeWidth="1.2" />

      {/* Cargo / Wingbox Body */}
      <rect
        x="22"
        y="22"
        width="216"
        height="74"
        rx="2"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="2"
      />
      <line x1="22" y1="80" x2="238" y2="80" stroke="#EA580C" strokeWidth="3" strokeOpacity="0.85" />
      <line x1="66" y1="22" x2="66" y2="96" stroke="currentColor" strokeWidth="1.1" />
      <line x1="110" y1="22" x2="110" y2="96" stroke="currentColor" strokeWidth="1.1" />
      <line x1="154" y1="22" x2="154" y2="96" stroke="currentColor" strokeWidth="1.1" />
      <line x1="198" y1="22" x2="198" y2="96" stroke="currentColor" strokeWidth="1.1" />

      {/* Heavy chassis rail */}
      <rect
        x="18"
        y="96"
        width="326"
        height="10"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.8"
      />

      {/* Commercial Cab Profile */}
      <path
        d="M246 96V38H304L340 62V96H246Z"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
      <path
        d="M284 46H300L326 63H284V46Z"
        fill="#FFFFFF"
        fillOpacity="0.45"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <line x1="272" y1="42" x2="272" y2="96" stroke="currentColor" strokeWidth="1.1" />
      <line x1="330" y1="74" x2="340" y2="74" stroke="currentColor" strokeWidth="1.6" />
      <line x1="330" y1="82" x2="340" y2="82" stroke="#EA580C" strokeWidth="2" />

      {/* Rear Dual-Axle Wheel Assembly */}
      <circle cx="82" cy="112" r="17" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="82" cy="112" r="7" stroke="#EA580C" strokeWidth="1.8" />
      <circle cx="128" cy="112" r="17" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="128" cy="112" r="7" stroke="#EA580C" strokeWidth="1.8" />

      {/* Front Steer Wheel Assembly */}
      <circle cx="298" cy="112" r="17" fill="#FFFFFF" fillOpacity="0.55" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="298" cy="112" r="7" stroke="#EA580C" strokeWidth="1.8" />

      {/* Wheelbase CAD callout ticks */}
      <line x1="82" y1="86" x2="82" y2="134" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" />
      <line x1="298" y1="86" x2="298" y2="134" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" />
    </svg>
  );
}

/**
 * Diagonal fleet livery stripe divider rule for section transitions and headers.
 */
export function FleetStripeDivider() {
  return (
    <div aria-hidden="true" className="flex h-1.5 w-full overflow-hidden border-y border-slate-300">
      <div className="w-2/3 bg-[#1E3A8A]" />
      <div className="w-1/6 bg-fleet-stripes" />
      <div className="w-1/6 bg-[#EA580C]" />
    </div>
  );
}

/**
 * High-character Hero backdrop with angled fleet livery bars, CAD grid watermark,
 * large heavy-duty dump truck silhouette, and legible left-side scrim.
 */
export function HeroTruckBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* Sweeping angled Mustika 88 diagonal fleet stripe band on right side */}
      <div
        className="absolute -right-24 top-0 h-full w-2/3 origin-top-right -skew-x-12 bg-[#1E3A8A]/[0.05] sm:w-1/2"
      />
      <div
        className="absolute -right-12 top-0 h-full w-32 -skew-x-12 bg-fleet-stripes-subtle sm:w-44"
      />
      <div
        className="absolute right-8 top-0 h-full w-3 -skew-x-12 bg-[#EA580C]/20 sm:right-28 sm:w-4"
      />
      <div
        className="absolute right-14 top-0 h-full w-6 -skew-x-12 bg-[#1E3A8A]/15 sm:right-36 sm:w-8"
      />

      {/* Top-left CAD tag */}
      <div className="absolute left-4 top-3 flex items-center gap-2 text-[#1E3A8A]/40 sm:left-6 lg:left-8">
        <span className="h-3 w-3 border-l-2 border-t-2 border-[#EA580C]/60" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em]">
          MUSTIKA 88 // COMMERCIAL TRUCK SHOWROOM
        </span>
      </div>

      {/* Large Chakra Petch background stencil watermark */}
      <div className="absolute bottom-4 left-4 font-display text-3xl font-bold uppercase tracking-[0.16em] text-[#1E3A8A]/[0.07] sm:left-8 sm:text-5xl lg:text-6xl">
        COMMERCIAL FLEET
      </div>

      {/* Heavy-Duty Dump Truck Illustration clearly visible behind hero right/center */}
      <TruckCadSvg
        variant="dump-truck"
        className="absolute bottom-2 right-[-28px] h-36 w-auto text-[#1E3A8A]/[0.20] sm:right-4 sm:h-52 lg:bottom-4 lg:right-8 lg:h-72 xl:h-80"
      />

      {/* Crisp scrim protecting headline, search bar & CTA contrast on the left */}
      <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/75 to-transparent lg:via-white/55" />
    </div>
  );
}

/**
 * Technical commercial truck blueprint wireframe, fleet stripe corner accents,
 * and Chakra Petch stencil watermark so scrolled sections stay textured and authentic.
 */
export function BlueprintBackdrop({
  position = 'bottom-right',
  tag = 'MUSTIKA 88 // FLEET SPEC',
  watermarkText = 'MUSTIKA 88',
  variant = 'cargo-box',
  showTruck = true,
  density = 'standard',
}: BlueprintBackdropProps) {
  const truckPositionClass =
    position === 'bottom-left'
      ? 'bottom-2 left-2 sm:left-6'
      : position === 'top-right'
        ? 'top-4 right-2 sm:right-8'
        : 'bottom-2 right-2 sm:right-8';

  const stencilPositionClass =
    position === 'bottom-left'
      ? 'top-3 right-3 sm:right-8'
      : 'bottom-3 left-3 sm:left-8';

  const truckToneClass =
    density === 'footer'
      ? 'text-[#1E3A8A]/[0.095]'
      : 'text-[#1E3A8A]/[0.135]';

  const watermarkToneClass =
    density === 'footer'
      ? 'text-[#1E3A8A]/[0.05]'
      : 'text-[#1E3A8A]/[0.075]';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* Subtle diagonal fleet corner accents */}
      <div className="absolute -right-8 top-0 h-16 w-28 -skew-x-12 bg-fleet-stripes-subtle opacity-90 sm:h-20 sm:w-40" />
      <div className="absolute -left-8 bottom-0 h-12 w-24 -skew-x-12 bg-[#1E3A8A]/[0.06] sm:h-16 sm:w-36" />

      {/* CAD corner tag */}
      <div className="absolute left-3 top-3 flex items-center gap-2 text-[#1E3A8A]/35 sm:left-6 sm:top-4">
        <span className="h-2.5 w-2.5 border-l-2 border-t-2 border-[#EA580C]/55" />
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] sm:text-[10px]">
          {tag}
        </span>
      </div>

      {/* Chakra Petch industrial typography watermark */}
      <div
        className={`absolute ${stencilPositionClass} font-display text-2xl font-bold uppercase tracking-[0.18em] ${watermarkToneClass} sm:text-4xl lg:text-5xl`}
      >
        {watermarkText}
      </div>

      {/* Commercial Truck CAD Wireframe Silhouette (0.08–0.15 visibility range) */}
      {showTruck && (
        <TruckCadSvg
          variant={variant}
          className={`absolute ${truckPositionClass} h-24 w-auto ${truckToneClass} sm:h-32 lg:h-40`}
        />
      )}
    </div>
  );
}
