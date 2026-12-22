import { JsonLd } from "@/components/json-ld";
import { SidebarNav } from "@/components/sidebar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { categoryGroups } from "@/data/category-groups";
import { countByGroup } from "@/lib/category-counts";
import { getDeals, getFavorites } from "@/lib/repository";
import { getSearchIndex } from "@/lib/search-index";
import { site } from "@/lib/site";

async function navCounts(): Promise<Record<string, number>> {
  const favs = await getFavorites();
  const deals = await getDeals();
  const counts: Record<string, number> = { "/favoritos": favs.length, "/chollos": deals.length };
  const byGroup = countByGroup([...favs, ...deals]);
  for (const g of categoryGroups) counts[`/categoria/${g.id}`] = byGroup[g.id] ?? 0;
  return counts;
}

/** Cabecera, menú y pie de la web pública. El panel (/admin) no los usa. */
export async function PublicShell({ children }: { children: React.ReactNode }) {
  const [counts, index] = await Promise.all([navCounts(), getSearchIndex()]);
  return (
    <>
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
    </>
  );
}
