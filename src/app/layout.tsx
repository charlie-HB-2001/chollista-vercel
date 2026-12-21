import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { AppChrome } from "@/components/app-chrome";
import { JsonLd } from "@/components/json-ld";
import { SidebarFooter, SidebarNav } from "@/components/sidebar";
import { categoryGroups } from "@/data/category-groups";
import { associateTag } from "@/lib/amazon";
import { getDeals, getFavorites } from "@/lib/repository";
import { getSearchIndex } from "@/lib/search-index";
import { site } from "@/lib/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} · Favoritos y chollos de Amazon España`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: site.locale,
    siteName: site.name,
    title: `${site.name} · Favoritos y chollos de Amazon España`,
    description: site.description,
    url: "/",
  },
  twitter: { card: "summary", title: site.name, description: site.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f5f7fb",
};

async function navCounts(): Promise<Record<string, number>> {
  const favs = await getFavorites();
  const deals = await getDeals();
  const counts: Record<string, number> = { "/favoritos": favs.length, "/chollos": deals.length };
  for (const g of categoryGroups) {
    counts[`/categoria/${g.id}`] =
      favs.filter((f) => g.categories.includes(f.categoryId)).length + deals.filter((d) => g.categories.includes(d.categoryId)).length;
  }
  return counts;
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [counts, index] = await Promise.all([navCounts(), getSearchIndex()]);
  return (
    <html lang="es" className={inter.variable}>
      <body className="min-h-dvh">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white">
          Saltar al contenido
        </a>
        <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, description: site.description, inLanguage: "es-ES" }} />
        <AppChrome index={index} counts={counts} />
        <div className="flex">
          <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-[16.5rem] shrink-0 flex-col overflow-y-auto pb-5 pl-3 pr-3 pt-2 lg:flex">
            <SidebarNav counts={counts} />
            <div className="mt-auto pt-8">
              <SidebarFooter />
            </div>
          </aside>
          <div className="min-w-0 flex-1">
            <main id="contenido" className="mx-auto max-w-[90rem] px-4 pb-10 pt-3 md:px-6 lg:pl-3 lg:pr-8 lg:pt-4">
              {children}
            </main>
            <footer className="mx-auto max-w-[90rem] px-4 pb-28 md:px-6 md:pb-10 lg:pl-3 lg:pr-8">
              <div className="flex flex-col gap-2 border-t border-line pt-6 text-[0.78rem] leading-relaxed text-muted md:flex-row md:justify-between">
                <p>
                  {associateTag()
                    ? "Como Afiliado de Amazon, Chollista obtiene ingresos por las compras adscritas que cumplen los requisitos aplicables."
                    : "Chollista es un proyecto independiente y no está afiliado, patrocinado ni respaldado por Amazon."}
                </p>
                <p>Los precios y la disponibilidad pueden cambiar. Consulta siempre el precio final en Amazon.</p>
              </div>
              <nav aria-label="Información legal" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem] text-ink-soft">
                <Link href="/sobre-nosotros" className="py-1 hover:underline">Sobre nosotros</Link>
                <Link href="/transparencia" className="py-1 hover:underline">Transparencia</Link>
                <Link href="/aviso-legal" className="py-1 hover:underline">Aviso legal</Link>
                <Link href="/privacidad" className="py-1 hover:underline">Privacidad y cookies</Link>
              </nav>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
