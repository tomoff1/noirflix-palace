type Props = {
  className?: string;
  showWordmark?: boolean;
  size?: number;
};

/**
 * Logo REDFLIX — version brutaliste néon cyber
 * Mark : carré brutaliste avec monogramme R coupé + bande cyan néon.
 */
export function Logo({ className = "", showWordmark = true, size = 36 }: Props) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_0_14px_oklch(0.65_0.31_12/0.55)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="redflix-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="oklch(0.78 0.30 12)" />
            <stop offset="60%" stopColor="oklch(0.65 0.31 12)" />
            <stop offset="100%" stopColor="oklch(0.50 0.25 14)" />
          </linearGradient>
        </defs>
        {/* Carré brutaliste (no rounded) */}
        <rect x="3" y="3" width="42" height="42" fill="url(#redflix-grad)" />
        {/* Inner brut frame */}
        <rect
          x="3.5"
          y="3.5"
          width="41"
          height="41"
          stroke="oklch(0.04 0 0)"
          strokeWidth="1"
          fill="none"
        />
        {/* Bande cyan néon en haut */}
        <rect x="3" y="3" width="42" height="3" fill="oklch(0.86 0.18 200)" />
        {/* Monogramme R minimal */}
        <path
          d="M14 40 V12 H28 a7 7 0 0 1 0 14 H19 l11 14"
          stroke="oklch(0.04 0 0)"
          strokeWidth="3.6"
          strokeLinecap="square"
          strokeLinejoin="miter"
          fill="none"
        />
        {/* Carré play marker */}
        <rect x="34" y="9" width="6" height="6" fill="oklch(0.04 0 0)" />
      </svg>
      {showWordmark && (
        <span className="text-display text-2xl md:text-[1.7rem] font-bold tracking-tight leading-none">
          <span className="text-foreground">RED</span>
          <span className="text-primary text-glow-red">/</span>
          <span className="text-foreground">FLIX</span>
        </span>
      )}
    </span>
  );
}
