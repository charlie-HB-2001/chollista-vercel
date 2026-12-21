import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgePercent } from "lucide-react";
import { DealsExplorer } from "@/components/deals-explorer";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/ui";
import { DealsFromUrl } from "@/components/url-params";
import { amazonProductUrl } from "@/lib/amazon";
import { getDeals } from "@/lib/repository";
import { withDealFilterFields } from "@/lib/search-index";

export const metadata: Metadata = {
  title: "Chollos de Amazon España: ofertas seleccionadas",
  description:
    "Ofertas de Amazon España seleccionadas a mano, con buscador y filtros por categoría, precio y descuento. Siempre con la fecha de publicación.",
  alternates: { canonical: "/chollos" },
  openGraph: { title: "Chollos · Chollista", url: "/chollos" },
};

export default function ChollosPage() {
  const deals = getDeals().map(withDealFilterFields);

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
            ...(amazonProductUrl(d.product.asin, null) ? { url: amazonProductUrl(d.product.asin, null) } : {}),
          })),
        }}
      />
      <PageHeader
        icon={<BadgePercent size={22} strokeWidth={1.75} />}
        title="Chollos"
        description="Ofertas puntuales seleccionadas a mano. El precio final es siempre el que muestre Amazon al comprar."
      />
      <Suspense fallback={<DealsExplorer deals={deals} />}>
        <DealsFromUrl deals={deals} />
      </Suspense>
    </>
  );
}
