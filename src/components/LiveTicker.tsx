export function LiveTicker() {
  const items = [
    "⚡ Téléchargements DIRECTS, sans attente",
    "🚀 Serveur ultra rapide, fibre & ADSL",
    "🎬 Nouveaux films chaque semaine en HD/4K",
    "💬 Communauté active 24/7",
    "📥 Apps & outils vérifiés sans pub",
    "🛡️ Connexion sécurisée HTTPS",
    "🎮 Quiz, jeux & demandes de films",
  ];
  const loop = [...items, ...items];
  return (
    <div className="relative overflow-hidden rounded-full gradient-cyber shadow-pink-glow">
      <div className="animate-marquee flex gap-10 whitespace-nowrap py-2.5 px-6 text-sm font-bold">
        {loop.map((t, i) => (
          <span key={i} className="inline-flex items-center gap-2 text-white drop-shadow">
            {t}
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/40 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/40 to-transparent" />
    </div>
  );
}
