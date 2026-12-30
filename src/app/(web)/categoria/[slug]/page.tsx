import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AffiliateNote } from "@/components/affiliate-note";
import { BreadcrumbData } from "@/components/breadcrumbs";
import { buttonClass } from "@/components/button";
import { CategoryExplorer } from "@/components/category-explorer";
import { GroupIcon, groupTone } from "@/components/category-icon";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { GuideText } from "@/components/guide-blocks";
import { GuideList } from "@/components/guide-list";
import { EmptyState } from "@/components/states";
import { CategoryFromUrl } from "@/components/url-params";
import { categoryAdvice } from "@/data/category-advice";
import { categoryGroups, groupById, type GroupId } from "@/data/category-groups";
import { guidePath, guidesOfGroup } from "@/data/guides";
import { withFavorites, withOffers } from "@/lib/listing";
import { getDeals, getFavorites } from "@/lib/repository";
import { withDealFilterFields, withFavoriteFilterFields } from "@/lib/search-index";
import { openGraph } from "@/lib/site";
import type { CategoryId } from "@/lib/types";

// Al guardar en el panel la página se rehace entera: sin esto, el menú (usePathname) la haría fallar.
export const instant = false;

export function generateStaticParams() {
  return categoryGroups.map((g) => ({ slug: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = groupById[slug as GroupId];
  if (!g) return {};
  const description = categoryAdvice[g.id].metaDescription;
  return {
    title: `${g.name}: favoritos y chollos de Amazon`,
    description,
    alternates: { canonical: `/categoria/${g.id}` },
    openGraph: openGraph({ title: g.name, description, path: `/categoria/${g.id}` }),
  };
}

export default async function CategoriaPage({ params }: PageProps<"/categoria/[slug]">) {
  const { slug } = await params;
  const g = groupById[slug as GroupId];
  if (!g) notFound();

  const inGroup = (e: { categoryId: CategoryId }) => g.categories.includes(e.categoryId);
  const [allDeals, allFavorites] = await Promise.all([getDeals(), getFavorites()]);
  const deals = withFavorites(allDeals.filter(inGroup), allFavorites).map(withDealFilterFields);
  const items = withOffers(allFavorites.filter(inGroup), allDeals).map(withFavoriteFilterFields);
  const tone = groupTone[g.id];
  const advice = categoryAdvice[g.id];
  // Las que ya enlazan los consejos no se repiten debajo.
  const guides = guidesOfGroup(g.id).filter((guide) => !advice.points.some((p) => p.text.includes(`(${guidePath(guide)})`)));

  return (
    <>
      <BreadcrumbData trail={[{ name: "Inicio", href: "/" }, { name: g.name, href: `/categoria/${g.id}` }]} />
      <PageHeader icon={<GroupIcon id={g.id} size={24} />} iconClassName={`${tone.soft} ${tone.text}`} title={g.name} description={g.description} />
      <AffiliateNote />
      {deals.length + items.length === 0 ? (
        <EmptyState title="Todavía no hay productos en esta categoría" text="Puedes elegir otra categoría en el menú o ver todos los favoritos." action={<Link href="/favoritos" className={buttonClass()}>Ver Favoritos</Link>} />
      ) : (
        <Suspense fallback={<CategoryExplorer group={g} deals={deals} items={items} />}>
          <CategoryFromUrl group={g} deals={deals} items={items} />
        </Suspense>
      )}
      <section className="mt-6">
        <SectionTitle title={advice.title} href="/guias" linkLabel="Ver las guías" shortLabel="Ver más" />
        <dl className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          {advice.points.map((p) => (
            <div key={p.title}>
              <dt className="text-body font-semibold">{p.title}</dt>
              <dd className="mt-1 text-body text-ink-soft">
                <GuideText>{p.text}</GuideText>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      {guides.length > 0 && (
        <section className="mt-6">
          <SectionTitle title={`Más guías de ${g.name.toLowerCase()}`} />
          <GuideList guides={guides} compact />
        </section>
      )}
    </>
  );
}
