export function Logo({ size = 36 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="relative shrink-0 rounded-2xl gradient-cyber flex items-center justify-center font-display font-extrabold text-white shadow-pink-glow"
        style={{ width: size, height: size, fontSize: size * 0.5 }}
        aria-hidden
      >
        N
        <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[var(--neon-green)] ring-2 ring-[var(--background)]" />
      </div>
      <span className="text-display text-lg md:text-xl font-extrabold tracking-tight">
        <span className="text-gradient-neon">NOIRFLIX</span>
      </span>
    </div>
  );
}
