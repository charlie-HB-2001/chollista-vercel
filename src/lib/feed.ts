import type { DealEntry } from "./repository";
import { formatDateTime } from "./format";
import { productPath, site } from "./site";

export const FEED_PATH = "/chollos/rss.xml";

/** Los caracteres de control no son válidos en XML ni escapados. */
export const escapeXml = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

type FeedDeal = Pick<DealEntry, "id" | "headline" | "summary" | "publishedAt" | "validUntil"> & { product: { slug: string }; category: { name: string } };

/** RSS 2.0 de los chollos publicados. Enlaza a sus fichas, nunca a Amazon, y no lleva precios: quien lo lee puede tardar días. */
export function dealsFeed(deals: FeedDeal[]): string {
  const items = deals.map((d) => {
    const text = [d.summary, d.validUntil && `Hasta el ${formatDateTime(d.validUntil)}.`].filter(Boolean).join(" ");
    return `    <item>
      <title>${escapeXml(d.headline)}</title>
      <link>${escapeXml(site.url + productPath(d.product))}</link>
      <guid isPermaLink="false">${escapeXml(d.id)}</guid>
      <pubDate>${new Date(d.publishedAt).toUTCString()}</pubDate>
      <category>${escapeXml(d.category.name)}</category>
      <description>${escapeXml(text)}</description>
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Chollos de ${site.name}</title>
    <link>${escapeXml(site.url)}/chollos</link>
    <description>Ofertas temporales de Amazon España, sin precio: consúltalo en Amazon. Publicidad: la web contiene enlaces de afiliado.</description>
    <language>es-ES</language>
    <atom:link href="${escapeXml(site.url + FEED_PATH)}" rel="self" type="application/rss+xml"/>
${items.join("\n")}
  </channel>
</rss>
`;
}
