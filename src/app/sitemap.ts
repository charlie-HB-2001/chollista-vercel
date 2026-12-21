import type { MetadataRoute } from "next";
import { categoryGroups } from "@/data/category-groups";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { path: "/", priority: 1, changeFrequency: "daily" as const },
    { path: "/chollos", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/favoritos", priority: 0.9, changeFrequency: "weekly" as const },
    ...categoryGroups.map((g) => ({ path: `/categoria/${g.id}`, priority: 0.7, changeFrequency: "weekly" as const })),
    { path: "/sobre-nosotros", priority: 0.4, changeFrequency: "yearly" as const },
    { path: "/transparencia", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/aviso-legal", priority: 0.2, changeFrequency: "yearly" as const },
    { path: "/privacidad", priority: 0.2, changeFrequency: "yearly" as const },
  ];
  return routes.map((r) => ({
    url: `${site.url}${r.path === "/" ? "" : r.path}`,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
