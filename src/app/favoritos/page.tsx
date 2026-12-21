import type { Metadata } from "next";
import { Suspense } from "react";
import { Star } from "lucide-react";
import { AffiliateNote } from "@/components/affiliate-note";
import { FavoritesExplorer } from "@/components/favorites-explorer";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/page-header";
import { FavoritesFromUrl } from "@/components/url-params";
import { publicProductUrl } from "@/lib/amazon";
import { withOffers } from "@/lib/listing";
import { getDeals, getFavorites } from "@/lib/repository";
import { withFavoriteFilterFields } from "@/lib/search-index";

export const metadata: Metadata = {
  title: "Favoritos de Amazon España por categorías",
  description:
    "Selección estable de productos de Amazon España: tecnología, hogar, cocina, belleza, cuidado personal y familia.",
  alternates: { canonical: "/favoritos" },
  openGraph: { title: "Favoritos · Chollista", url: "/favoritos" },
};

export default async function FavoritosPage() {
  const items = withOffers(await getFavorites(), await getDeals()).map(withFavoriteFilterFields);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Favoritos de Chollista",
          numberOfItems: items.length,
          itemListElement: items.map((f, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: f.product.brand ? `${f.product.brand} ${f.product.name}` : f.product.name,
            ...(publicProductUrl(f.product, null) ? { url: publicProductUrl(f.product, null) } : {}),
          })),
        }}
      />
      <PageHeader
        icon={<Star size={22} strokeWidth={1.75} />}
        title="Favoritos"
        description="Una selección estable de productos de Amazon España, organizada por categorías. No depende de que estén en oferta: para eso está Chollos."
      />
      <AffiliateNote />
      <Suspense fallback={<FavoritesExplorer items={items} />}>
        <FavoritesFromUrl items={items} />
      </Suspense>
    </>
  );
}
