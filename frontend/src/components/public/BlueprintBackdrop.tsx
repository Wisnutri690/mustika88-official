interface BlueprintBackdropProps {
  position?: 'bottom-right' | 'top-right' | 'bottom-left';
  tag?: string;
  showTruck?: boolean;
}

/**
 * Technical commercial truck blueprint wireframe and stencil watermark
 * to give scrolled public sections authentic showroom depth without obscuring copy.
 */
export function BlueprintBackdrop({
  position = 'bottom-right',
  tag = 'MUSTIKA 88 // FLEET SPEC',
  showTruck = true,
}: BlueprintBackdropProps) {
  const truckPositionClass =
    position === 'bottom-left'
      ? 'bottom-3 left-4 sm:left-8'
      : position === 'top-right'
        ? 'top-4 right-4 sm:right-8'
        : 'bottom-3 right-4 sm:right-8';

  const stencilPositionClass =
    position === 'bottom-left'
      ? 'top-4 right-4 sm:right-8'
      : 'bottom-4 left-4 sm:left-8';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* Subtle crosshairs at top-left corner */}
      <div className="absolute left-4 top-4 hidden items-center gap-2 text-[#1E3A8A]/25 sm:flex">
        <span className="h-3 w-3 border-l border-t border-[#1E3A8A]/35" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em]">
          {tag}
        </span>
      </div>

      {/* Subtle MUSTIKA 88 industrial watermark */}
      <div
        className={`absolute ${stencilPositionClass} hidden font-display text-3xl font-extrabold uppercase tracking-[0.18em] text-[#1E3A8A]/[0.055] sm:block lg:text-5xl`}
      >
        MUSTIKA 88
      </div>

      {/* Technical Commercial Box/Heavy Truck CAD Wireframe Silhouette */}
      {showTruck && (
        <svg
          viewBox="0 0 360 140"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`absolute ${truckPositionClass} h-24 w-auto text-[#1E3A8A]/[0.085] sm:h-32 lg:h-40`}
        >
          {/* Baseline chassis dimension track */}
          <line
            x1="12"
            y1="122"
            x2="348"
            y2="122"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          <line x1="12" y1="116" x2="12" y2="128" stroke="currentColor" strokeWidth="1.2" />
          <line x1="348" y1="116" x2="348" y2="128" stroke="currentColor" strokeWidth="1.2" />

          {/* Cargo / Box Body */}
          <rect
            x="24"
            y="22"
            width="206"
            height="72"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          {/* Structural ribs on cargo body */}
          <line x1="68" y1="22" x2="68" y2="94" stroke="currentColor" strokeWidth="1" />
          <line x1="112" y1="22" x2="112" y2="94" stroke="currentColor" strokeWidth="1" />
          <line x1="156" y1="22" x2="156" y2="94" stroke="currentColor" strokeWidth="1" />
          <line x1="200" y1="22" x2="200" y2="94" stroke="currentColor" strokeWidth="1" />

          {/* Heavy chassis rail */}
          <rect
            x="20"
            y="94"
            width="312"
            height="10"
            stroke="currentColor"
            strokeWidth="1.6"
          />

          {/* Commercial Cab Profile */}
          <path
            d="M238 94V38H292L326 62V94H238Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="miter"
          />
          {/* Cab Windshield */}
          <path
            d="M276 46H290L314 63H276V46Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          {/* Cab Door Seam */}
          <line x1="264" y1="42" x2="264" y2="94" stroke="currentColor" strokeWidth="1" />
          {/* Grille & Bumper */}
          <line x1="318" y1="73" x2="326" y2="73" stroke="currentColor" strokeWidth="1.5" />
          <line x1="318" y1="80" x2="326" y2="80" stroke="currentColor" strokeWidth="1.5" />

          {/* Rear Dual-Axle Wheel Assembly */}
          <circle cx="80" cy="105" r="16" stroke="currentColor" strokeWidth="2" />
          <circle cx="80" cy="105" r="7" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="122" cy="105" r="16" stroke="currentColor" strokeWidth="2" />
          <circle cx="122" cy="105" r="7" stroke="currentColor" strokeWidth="1.4" />

          {/* Front Steer Wheel Assembly */}
          <circle cx="288" cy="105" r="16" stroke="currentColor" strokeWidth="2" />
          <circle cx="288" cy="105" r="7" stroke="currentColor" strokeWidth="1.4" />

          {/* Wheelbase CAD callout ticks */}
          <line x1="80" y1="84" x2="80" y2="126" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" />
          <line x1="288" y1="84" x2="288" y2="126" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 3" />
        </svg>
      )}
    </div>
  );
}
