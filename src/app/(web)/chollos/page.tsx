import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgePercent } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { AmazonPages } from "@/components/amazon-pages";
import { DealsExplorer } from "@/components/deals-explorer";
import { FeedLink } from "@/components/feed-link";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/page-header";
import { DealsFromUrl } from "@/components/url-params";
import { withFavorites } from "@/lib/listing";
import { getDeals, getFavorites } from "@/lib/repository";
import { openGraph } from "@/lib/site";
import { withDealFilterFields } from "@/lib/search-index";
import { productPath, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Chollos de Amazon España: ofertas por categorías",
  description:
    "Ofertas de Amazon España con buscador, categorías y fecha de publicación. Consulta el precio actual en Amazon.",
  alternates: { canonical: "/chollos" },
  openGraph: openGraph({ title: "Chollos", path: "/chollos" }),
};

export default async function ChollosPage() {
  const deals = withFavorites(await getDeals(), await getFavorites()).map(withDealFilterFields);

  return (
    <>
      <FeedLink />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Chollos de Chollista",
          numberOfItems: deals.length,
          itemListElement: deals.map((d, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: d.headline,
            url: `${site.url}${productPath(d.product)}`,
          })),
        }}
      />
      <PageHeader
        icon={<BadgePercent size={24} strokeWidth={1.75} aria-hidden />}
        title="Chollos"
        description="Ofertas temporales de Amazon España, con su fecha de publicación. Consulta el precio actual y la disponibilidad en Amazon."
      />
      <AffiliateNote />
      <Suspense fallback={<DealsExplorer deals={deals} />}>
        <DealsFromUrl deals={deals} />
      </Suspense>
      <AmazonPages className="mt-6" />
    </>
  );
}
