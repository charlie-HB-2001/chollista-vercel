import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AffiliateNote } from "@/components/affiliate-note";
import { GroupIcon } from "@/components/category-icon";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { ProductGrid } from "@/components/product-grid";
import { categoryGroups, groupById, type GroupId } from "@/data/category-groups";
import { dealListing, favoriteListing } from "@/lib/listing";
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
  const favs = (await getFavorites()).filter((f) => g.categories.includes(f.categoryId));

  return (
    <>
      <PageHeader icon={<GroupIcon id={g.id} size={22} />} title={g.name} description={g.description} />
      <AffiliateNote />
      {deals.length > 0 && (
        <section className="mb-10">
          <SectionTitle title="Chollos" count={deals.length} href={`/chollos?categoria=${g.id}`} linkLabel="Filtrar en Chollos" />
          <ProductGrid items={deals.map(dealListing)} />
        </section>
      )}
      <section>
        <SectionTitle title="Favoritos" count={favs.length} href={`/favoritos?categoria=${g.id}`} linkLabel="Ver en Favoritos" />
        <ProductGrid items={favs.map(favoriteListing)} />
      </section>
    </>
  );
}
