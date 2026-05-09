type Props = {
  className?: string;
  showWordmark?: boolean;
  size?: number;
};

/**
 * Logo officiel REDFLIX
 * Mark : monogramme R cinéma fait d'une bande pellicule, accent goutte rouge.
 */
export function Logo({ className = "", showWordmark = true, size = 32 }: Props) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_0_18px_oklch(0.56_0.23_27/0.45)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="redflix-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="oklch(0.72 0.27 27)" />
            <stop offset="55%" stopColor="oklch(0.56 0.23 27)" />
            <stop offset="100%" stopColor="oklch(0.38 0.2 25)" />
          </linearGradient>
          <linearGradient id="redflix-shine" x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="white" stopOpacity="0.35" />
            <stop offset="60%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Tile */}
        <rect x="2" y="2" width="44" height="44" rx="11" fill="url(#redflix-grad)" />
        <rect x="2" y="2" width="44" height="44" rx="11" fill="url(#redflix-shine)" />
        <rect
          x="2.5"
          y="2.5"
          width="43"
          height="43"
          rx="10.5"
          stroke="white"
          strokeOpacity="0.18"
        />
        {/* Film perforations bande gauche */}
        <g fill="white" fillOpacity="0.85">
          <rect x="7" y="9" width="3" height="3" rx="0.6" />
          <rect x="7" y="15" width="3" height="3" rx="0.6" />
          <rect x="7" y="21" width="3" height="3" rx="0.6" />
          <rect x="7" y="27" width="3" height="3" rx="0.6" />
          <rect x="7" y="33" width="3" height="3" rx="0.6" />
          <rect x="7" y="39" width="3" height="3" rx="0.6" fillOpacity="0.4" />
        </g>
        {/* Monogramme R stylisé */}
        <path
          d="M16 38 V12 H28 a7 7 0 0 1 0 14 H21 l9 12"
          stroke="white"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Goutte / play marker */}
        <circle cx="36" cy="14" r="3" fill="white" />
      </svg>
      {showWordmark && (
        <span className="text-display text-2xl md:text-[1.7rem] font-bold tracking-[0.16em] leading-none">
          <span className="text-primary text-glow-red">RED</span>
          <span className="text-foreground">FLIX</span>
        </span>
      )}
    </span>
  );
}
