import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgePercent } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { DealsExplorer } from "@/components/deals-explorer";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/page-header";
import { DealsFromUrl } from "@/components/url-params";
import { publicProductUrl } from "@/lib/amazon";
import { getDeals } from "@/lib/repository";
import { withDealFilterFields } from "@/lib/search-index";

export const metadata: Metadata = {
  title: "Chollos de Amazon España: ofertas por categorías",
  description:
    "Ofertas de Amazon España con buscador, categorías y fecha de publicación. Consulta el precio actual en Amazon.",
  alternates: { canonical: "/chollos" },
  openGraph: { title: "Chollos · Chollista", url: "/chollos" },
};

export default async function ChollosPage() {
  const deals = (await getDeals()).map(withDealFilterFields);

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
        icon={<BadgePercent size={22} strokeWidth={1.75} />}
        title="Chollos"
        description="Ofertas seleccionadas de Amazon España, con su fecha de publicación. Consulta el precio actual y la disponibilidad en Amazon."
      />
      <AffiliateNote />
      <Suspense fallback={<DealsExplorer deals={deals} />}>
        <DealsFromUrl deals={deals} />
      </Suspense>
    </>
  );
}
