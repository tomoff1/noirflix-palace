export function LiveTicker() {
  const items = [
    "🚀 Serveur ultra rapide, optimisé fibre & ADSL",
    "🎬 Nouveaux films chaque semaine",
    "💬 Rejoins la discussion communautaire",
    "📥 Téléchargements vérifiés sans pub",
    "🎮 Quiz & jeux pour la détente",
    "🛡️ Connexion sécurisée HTTPS",
  ];
  const loop = [...items, ...items];
  return (
    <div className="relative overflow-hidden rounded-full glass">
      <div className="animate-marquee flex gap-10 whitespace-nowrap py-2.5 px-6 text-sm font-medium">
        {loop.map((t, i) => (
          <span key={i} className="inline-flex items-center gap-2 text-white/85">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--neon-cyan)] shadow-cyan-glow" />
            {t}
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[var(--background)] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[var(--background)] to-transparent" />
    </div>
  );
}
