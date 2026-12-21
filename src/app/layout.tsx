import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { JsonLd } from "@/components/json-ld";
import { Logo } from "@/components/logo";
import { SidebarFooter, SidebarNav } from "@/components/sidebar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { categoryGroups } from "@/data/category-groups";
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
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-control focus:bg-ink focus:px-4 focus:py-2 focus:text-label focus:text-white">
          Saltar al contenido
        </a>
        <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, description: site.description, inLanguage: "es-ES" }} />
        <div className="lg:flex">
          <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-line bg-panel px-3 pb-5 lg:flex">
            <div className="flex h-16 shrink-0 items-center pl-3">
              <Logo />
            </div>
            <div className="pt-2">
              <SidebarNav counts={counts} />
            </div>
            <div className="mt-auto pt-8">
              <SidebarFooter />
            </div>
          </aside>
          <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
            <SiteHeader index={index} counts={counts} />
            <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-[84rem] flex-1 px-4 pb-12 pt-6 focus:outline-none md:px-6 lg:px-8">
              {children}
            </main>
            <SiteFooter />
          </div>
        </div>
      </body>
    </html>
  );
}
