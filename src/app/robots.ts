import type { MetadataRoute } from "next";
import { FEED_PATH } from "@/lib/feed";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    // Google admite un RSS como mapa del sitio: así se entera antes de los chollos nuevos.
    sitemap: [`${site.url}/sitemap.xml`, `${site.url}${FEED_PATH}`],
    host: site.url,
  };
}
