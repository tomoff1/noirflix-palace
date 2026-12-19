import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center glass-strong rounded-3xl p-8 shadow-pop">
        <h1 className="text-display text-7xl font-extrabold text-gradient-neon">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page introuvable</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Cette page n'existe pas ou a été déplacée.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center pill gradient-cyber px-5 h-10 text-sm font-semibold text-white shadow-pink-glow hover:scale-[1.02] transition-transform"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center glass-strong rounded-3xl p-8 shadow-pop">
        <h1 className="text-display text-2xl font-bold text-foreground">
          Oups, cette page n'a pas pu charger
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Un problème technique est survenu. Réessaie ou reviens à l'accueil.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="inline-flex items-center justify-center pill gradient-cyber px-5 h-10 text-sm font-semibold text-white shadow-pink-glow hover:scale-[1.02] transition-transform"
          >
            Réessayer
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center pill glass px-5 h-10 text-sm font-semibold text-foreground hover:bg-white/10 transition-colors"
          >
            Accueil
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "NoirFlix — Films, apps & communauté" },
      { name: "description", content: "NoirFlix : streaming illimité, téléchargements vérifiés, chat en direct, quiz et plus." },
      { name: "author", content: "NoirFlix" },
      { property: "og:title", content: "NoirFlix — Films, apps & communauté" },
      { property: "og:description", content: "Streaming illimité, téléchargements vérifiés, chat en direct, quiz et plus." },
      { property: "og:type", content: "website" },
      
      { name: "twitter:title", content: "NoirFlix" },
      { name: "twitter:description", content: "Films, apps & communauté." },
      { property: "og:image", content: "https://noirflixhub.life/og-noirflix.jpg" },
      { property: "og:url", content: "https://noirflixhub.life" },
      { property: "og:site_name", content: "NoirFlix" },
      { property: "og:locale", content: "fr_FR" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://noirflixhub.life/og-noirflix.jpg" },
      { name: "theme-color", content: "#0a0014" },
      { name: "google-site-verification", content: "vW8PJnuFDWqpzFfqdgtKjkL04MezKNtaLZ7Vuxy7A2E" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@300;400;500;600;700;800&display=swap" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "apple-touch-icon", href: "/favicon.svg" },
      { rel: "canonical", href: "https://noirflixhub.life" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "NoirFlix",
          alternateName: "NoirFlix Hub",
          url: "https://noirflixhub.life",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://noirflixhub.life/browse?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "NoirFlix",
          url: "https://noirflixhub.life",
          logo: "https://noirflixhub.life/favicon.svg",
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

import { AuthProvider } from "@/hooks/useAuth";
import { Toaster } from "@/components/ui/sonner";
import { UserChatBot } from "@/components/UserChatBot";
import { CookieBanner } from "@/components/CookieBanner";

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Outlet />
        <UserChatBot />
        <CookieBanner />
        <Toaster theme="dark" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
