import type { Metadata } from "next";
import { Suspense } from "react";
import { Star } from "lucide-react";
import { FavoritesExplorer } from "@/components/favorites-explorer";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/ui";
import { FavoritesFromUrl } from "@/components/url-params";
import { amazonProductUrl } from "@/lib/amazon";
import { getFavorites } from "@/lib/repository";
import { withFavoriteFilterFields } from "@/lib/search-index";

export const metadata: Metadata = {
  title: "Favoritos de Amazon: productos que recomendamos",
  description:
    "Nuestra selección de productos favoritos de Amazon España: tecnología, hogar, cocina, belleza, cuidado personal y familia.",
  alternates: { canonical: "/favoritos" },
  openGraph: { title: "Favoritos · Chollista", url: "/favoritos" },
};

export default function FavoritosPage() {
  const items = getFavorites().map(withFavoriteFilterFields);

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
            ...(amazonProductUrl(f.product.asin, null) ? { url: amazonProductUrl(f.product.asin, null) } : {}),
          })),
        }}
      />
      <PageHeader
        icon={<Star size={22} strokeWidth={1.75} />}
        title="Favoritos"
        description={`${items.length} productos que usamos, repetimos y recomendamos, organizados por categoría.`}
      />
      <Suspense fallback={<FavoritesExplorer items={items} />}>
        <FavoritesFromUrl items={items} />
      </Suspense>
    </>
  );
}
