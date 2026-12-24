import type { MetadataRoute } from "next";
import { categoryGroups } from "@/data/category-groups";
import { getDeals } from "@/lib/repository";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const latest = (await getDeals())[0]?.publishedAt;
  const routes = [
    { path: "/", priority: 1, changeFrequency: "daily" as const, lastModified: latest },
    { path: "/chollos", priority: 0.9, changeFrequency: "daily" as const, lastModified: latest },
    { path: "/favoritos", priority: 0.9, changeFrequency: "weekly" as const },
    ...categoryGroups.map((g) => ({ path: `/categoria/${g.id}`, priority: 0.7, changeFrequency: "weekly" as const })),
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
