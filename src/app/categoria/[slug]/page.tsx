import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AffiliateNote } from "@/components/affiliate-note";
import { buttonClass } from "@/components/button";
import { GroupIcon } from "@/components/category-icon";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { ProductGrid } from "@/components/product-grid";
import { EmptyState } from "@/components/states";
import { categoryGroups, groupById, type GroupId } from "@/data/category-groups";
import { countByGroup } from "@/lib/category-counts";
import { dealListing, favoriteListing, withOffers } from "@/lib/listing";
import { getDeals, getFavorites } from "@/lib/repository";

export function generateStaticParams() {
  return categoryGroups.map((g) => ({ slug: g.id }));
}


export async function generateMetadata({ params }: PageProps<"/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = groupById[slug as GroupId];
  if (!g) return {};
  return {
    title: `${g.name}: favoritos y chollos de Amazon`,
    description: `${g.description} Productos y ofertas de ${g.name.toLowerCase()} en Amazon España.`,
    alternates: { canonical: `/categoria/${g.id}` },
  };
}

export default async function CategoriaPage({ params }: PageProps<"/categoria/[slug]">) {
  const { slug } = await params;
  const g = groupById[slug as GroupId];
  if (!g) notFound();

  const deals = (await getDeals()).filter((d) => g.categories.includes(d.categoryId));
  const favs = withOffers(await getFavorites(), deals).filter((f) => g.categories.includes(f.categoryId));
  // El mismo recuento que el menú: un producto que esté en las dos secciones cuenta una vez.
  const total = countByGroup([...favs, ...deals])[g.id] ?? 0;
  const repeated = favs.length + deals.length - total;

  return (
    <>
      <PageHeader icon={<GroupIcon id={g.id} size={22} />} title={g.name} description={g.description} />
      <p className="-mt-2 mb-3 text-label text-ink-soft">
        <span className="tabular font-medium">
          {total} {total === 1 ? "producto" : "productos"}
        </span>
        {repeated > 0 && `, ${repeated === 1 ? "uno de ellos" : `${repeated} de ellos`} en Favoritos y también en Chollos`}
      </p>
      <AffiliateNote />
      {total === 0 && <EmptyState title="Todavía no hay productos en esta categoría" text="Puedes elegir otra categoría en el menú o ver todos los favoritos." action={<Link href="/favoritos" className={buttonClass()}>Ver Favoritos</Link>} />}
      {deals.length > 0 && (
        <section className="mb-10">
          <SectionTitle title="Chollos" count={deals.length} href={`/chollos?categoria=${g.id}`} linkLabel="Filtrar en Chollos" />
          <ProductGrid items={deals.map(dealListing)} />
        </section>
      )}
      {favs.length > 0 && (
        <section>
          <SectionTitle title="Favoritos" count={favs.length} href={`/favoritos?categoria=${g.id}`} linkLabel="Filtrar en Favoritos" />
          <ProductGrid items={favs.map(favoriteListing)} />
        </section>
      )}
    </>
  );
}
