import type { Metadata } from "next";
import { Suspense } from "react";
import { AffiliateNote } from "@/components/affiliate-note";
import { DealsExplorer } from "@/components/deals-explorer";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/page-header";
import { DealsFromUrl } from "@/components/url-params";
import { publicProductUrl } from "@/lib/amazon";
import { withFavorites } from "@/lib/listing";
import { getDeals, getFavorites } from "@/lib/repository";
import { openGraph } from "@/lib/site";
import { withDealFilterFields } from "@/lib/search-index";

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
            ...(publicProductUrl(d.product, null) ? { url: publicProductUrl(d.product, null) } : {}),
          })),
        }}
      />
      <PageHeader
        title="Chollos"
        description="Ofertas temporales de Amazon España, con su fecha de publicación. Consulta el precio actual y la disponibilidad en Amazon."
      />
      <AffiliateNote />
      <Suspense fallback={<DealsExplorer deals={deals} />}>
        <DealsFromUrl deals={deals} />
      </Suspense>
    </>
  );
}
