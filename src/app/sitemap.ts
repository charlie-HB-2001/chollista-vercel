import type { MetadataRoute } from "next";
import { categoryGroups } from "@/data/category-groups";
import { guidePath, guides } from "@/data/guides";
import { profileOf } from "@/data/product-profiles";
import { REYES_PATH } from "@/data/reyes";
import { toolPath, tools, TOOLS_PATH } from "@/data/tools";
import { getCatalog } from "@/lib/catalog/public";
import { getDeals } from "@/lib/repository";
import { productPath, site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const latest = (await getDeals())[0]?.publishedAt;
  // Las demás fichas llevan noindex (ver producto/[slug]).
  const products = (await getCatalog()).products.flatMap((p) => {
    const profile = profileOf(p);
    return profile ? [{ path: productPath(p), priority: 0.6, changeFrequency: "monthly" as const, lastModified: profile.reviewedAt }] : [];
  });
  const routes = [
    { path: "/", priority: 1, changeFrequency: "daily" as const, lastModified: latest },
    { path: "/chollos", priority: 0.9, changeFrequency: "daily" as const, lastModified: latest },
    { path: "/favoritos", priority: 0.9, changeFrequency: "weekly" as const },
    ...categoryGroups.map((g) => ({ path: `/categoria/${g.id}`, priority: 0.7, changeFrequency: "weekly" as const })),
    { path: "/guias", priority: 0.8, changeFrequency: "weekly" as const, lastModified: guides.map((g) => g.reviewedAt).sort().at(-1) },
    ...guides.map((g) => ({ path: guidePath(g), priority: 0.8, changeFrequency: "monthly" as const, lastModified: g.reviewedAt })),
    { path: TOOLS_PATH, priority: 0.8, changeFrequency: "monthly" as const, lastModified: tools.map((t) => t.reviewedAt).sort().at(-1) },
    ...tools.map((t) => ({ path: toolPath(t), priority: 0.8, changeFrequency: "monthly" as const, lastModified: t.reviewedAt })),
    { path: REYES_PATH, priority: 0.7, changeFrequency: "monthly" as const },
    ...products,
    { path: "/sobre-nosotros", priority: 0.4, changeFrequency: "yearly" as const },
    { path: "/transparencia", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/aviso-legal", priority: 0.2, changeFrequency: "yearly" as const },
    { path: "/privacidad", priority: 0.2, changeFrequency: "yearly" as const },
  ];
  return routes.map((r) => ({
    ...("lastModified" in r && r.lastModified && { lastModified: r.lastModified }),
    url: `${site.url}${r.path === "/" ? "" : r.path}`,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
