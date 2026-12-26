import { categoryGroups, type GroupId } from "@/data/category-groups";
import { homeGuides } from "./casa";
import { dailyGuides } from "./diario";
import { peopleGuides } from "./personas";
import { technologyGuides } from "./tecnologia";
import type { Guide } from "./types";

export type { Guide, GuideBlock, GuideSource } from "./types";

const written: Guide[] = [...technologyGuides, ...homeGuides, ...peopleGuides, ...dailyGuides];

/** En el orden del índice: primero la que vale para cualquier compra y después, por categorías. */
export const guides: Guide[] = [...written.filter((g) => !g.group), ...categoryGroups.flatMap((c) => written.filter((g) => g.group === c.id))];

/** El índice por apartados: la dirección de cada uno es `/guias#id`. Una categoría sin guías no sale. */
export const guideSections = [{ id: "cualquier-compra", name: "Para cualquier compra", group: null }, ...categoryGroups.map((c) => ({ id: c.id as string, name: c.name, group: c.id as GroupId | null }))]
  .map((s) => ({ ...s, guides: guides.filter((g) => g.group === s.group) }))
  .filter((s) => s.guides.length > 0);

export const guidePath = (guide: Pick<Guide, "slug">) => `/guias/${guide.slug}`;
/** Imagen para compartirla y para Google. */
export const guideImagePath = (guide: Pick<Guide, "slug">) => `${guidePath(guide)}/imagen.png`;
export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);
export const guidesOfGroup = (group: GroupId) => guides.filter((g) => g.group === group);
export const guidesOfProduct = (slug: string) => guides.filter((g) => g.products.some((p) => p.slug === slug));

/** Para seguir leyendo: las de su categoría y, si faltan, las demás. Empieza por la siguiente del índice, para que se llegue a todas y no siempre a las primeras. */
export function relatedGuides(guide: Guide, limit = 3): Guide[] {
  const at = guides.indexOf(guide);
  const others = [...guides.slice(at + 1), ...guides.slice(0, at)];
  return [...others.filter((g) => g.group === guide.group), ...others.filter((g) => g.group !== guide.group)].slice(0, limit);
}
