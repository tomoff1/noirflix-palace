export function isNewItem(created_at?: string | null, days = 7) {
  if (!created_at) return false;
  return Date.now() - new Date(created_at).getTime() < days * 86400_000;
}

export function NewBadge({ created_at, className = "" }: { created_at?: string | null; className?: string }) {
  if (!isNewItem(created_at)) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider gradient-cyber text-white shadow-pink-glow ${className}`}
    >
      ✨ Nouveau
    </span>
  );
}
