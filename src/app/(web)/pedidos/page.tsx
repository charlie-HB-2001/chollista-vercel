import type { Metadata } from "next";
import Link from "next/link";
import { AffiliateNote } from "@/components/affiliate-note";
import { buttonClass } from "@/components/button";
import { PageHeader } from "@/components/page-header";
import { ProductGrid } from "@/components/product-grid";
import { EmptyState } from "@/components/states";
import { getCommunityListings } from "@/lib/product-detail";
import { openGraph } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pedidos del grupo de Telegram",
  description: "Productos de Amazon España que han pedido las personas de nuestro grupo de Telegram.",
  alternates: { canonical: "/pedidos" },
  openGraph: openGraph({ title: "Pedidos del grupo", path: "/pedidos" }),
  // Como las fichas: listado breve, sin precio ni foto.
  robots: { index: false, follow: true },
};

export default async function PedidosPage() {
  const items = await getCommunityListings();
  return (
    <>
      <PageHeader title="Pedidos del grupo" description="Lo que piden las personas de nuestro grupo de Telegram. Se añade solo: no son recomendaciones ni ofertas." />
      <AffiliateNote />
      {items.length ? (
        <ProductGrid items={items} saveOnMobile />
      ) : (
        <EmptyState title="Todavía no hay pedidos" text="Aquí aparecerán los productos que se pidan en el grupo." action={<Link href="/favoritos" className={buttonClass()}>Ver Favoritos</Link>} />
      )}
    </>
  );
}
