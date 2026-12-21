import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AffiliateNote } from "@/components/affiliate-note";
import { DealCard } from "@/components/deal-card";
import { FavoriteCard } from "@/components/favorite-card";
import { GroupIcon } from "@/components/category-icon";
import { PageHeader, SectionTitle } from "@/components/ui";
import { categoryGroups, groupById, type GroupId } from "@/data/category-groups";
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
          <ul className="grid animate-fade-up gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {deals.map((d) => (
              <li key={d.id}>
                <DealCard deal={d} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <SectionTitle title="Favoritos" count={favs.length} href={`/favoritos?categoria=${g.id}`} linkLabel="Ver en Favoritos" />
        <ul className="grid animate-fade-up gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {favs.map((f) => (
            <li key={f.id}>
              <FavoriteCard item={f} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
