import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { JsonLd } from "@/components/json-ld";
import { SidebarNav } from "@/components/sidebar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { categoryGroups } from "@/data/category-groups";
import { countByGroup } from "@/lib/category-counts";
import { getDeals, getFavorites } from "@/lib/repository";
import { getSearchIndex } from "@/lib/search-index";
import { site } from "@/lib/site";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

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
  themeColor: "#f3f6fb",
};

async function navCounts(): Promise<Record<string, number>> {
  const favs = await getFavorites();
  const deals = await getDeals();
  const counts: Record<string, number> = { "/favoritos": favs.length, "/chollos": deals.length };
  const byGroup = countByGroup([...favs, ...deals]);
  for (const g of categoryGroups) counts[`/categoria/${g.id}`] = byGroup[g.id] ?? 0;
  return counts;
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [counts, index] = await Promise.all([navCounts(), getSearchIndex()]);
  return (
    <html lang="es" className={geist.variable}>
      <body className="min-h-dvh">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-control focus:bg-ink focus:px-4 focus:py-2 focus:text-label focus:text-white">
          Saltar al contenido
        </a>
        <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, description: site.description, inLanguage: "es-ES" }} />
        <SiteHeader index={index} counts={counts} />
        <div className="mx-auto max-w-[100rem] lg:flex">
          <aside className="sticky top-17 hidden h-[calc(100dvh-4.25rem)] w-58 shrink-0 overflow-y-auto px-3 pb-6 pt-2 lg:block">
            <SidebarNav counts={counts} />
          </aside>
          <div className="flex min-h-[calc(100dvh-4.25rem)] min-w-0 flex-1 flex-col md:px-6 lg:pl-1 lg:pr-4">
            <main id="contenido" tabIndex={-1} className="flex-1 rounded-t-panel border-line bg-panel px-4 pb-10 pt-6 focus:outline-none md:rounded-panel md:border md:px-7 md:pt-7 xl:px-8">
              {children}
            </main>
            <SiteFooter />
          </div>
        </div>
      </body>
    </html>
  );
}
