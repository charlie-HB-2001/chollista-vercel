import { groupById, groupOf } from "@/data/category-groups";
import { guides, type Guide } from "@/data/guides";
import { REYES_PATH, REYES_TITLE } from "@/data/reyes";
import { buildSearchText } from "./deal-filters";
import { getDeals, getFavorites, type DealEntry, type FavoriteEntry } from "./repository";

export interface SearchItem {
  id: string;
  productId: string;
  slug: string;
  kind: "deal" | "favorite" | "guide";
  title: string;
  brand: string | null;
  category: string;
  categoryId: string;
  price: number | null;
  /** false si el precio no se ha comprobado nunca en Amazon. */
  priceChecked: boolean;
  searchText: string;
  /** Página propia, cuando no es la de una guía ni la de un producto. */
  path?: string;
}

/** Solo campos públicos. Incluye el nombre del grupo para que «hogar» encuentre también los básicos de casa. */
export function dealSearchText(d: DealEntry) {
  const group = groupOf(d.categoryId);
  return buildSearchText([d.headline, d.product.name, d.product.brand, d.product.description, d.summary, ...d.highlights, ...(d.product.keywords ?? []), d.category.name, group && groupById[group].name]);
}

export function favoriteSearchText(f: FavoriteEntry) {
  const group = groupOf(f.categoryId);
  // El texto de los que llegan de Telegram es el mismo en todos: buscar «grupo» o «precio» los traería todos.
  return buildSearchText([f.product.name, f.product.brand, f.origin ? null : f.product.description, ...(f.product.keywords ?? []), f.category.name, group && groupById[group].name]);
}

/** Título y resumen, no el texto entero: si no, casi cualquier palabra traería alguna guía. */
const guideSearchText = (g: Guide) => buildSearchText([g.title, g.metaTitle, g.description, g.group && groupById[g.group].name]);

/** Con qué palabras se buscan regalos. Sin nombres de categorías: quien escribe «cocina» no busca regalos. */
const reyesSearchText = buildSearchText([REYES_TITLE, "regalo regalos regalar Reyes Magos Navidad Papá Noel amigo invisible", "niño niña niños niñas hijo hija familia madre padre abuelo abuela pareja amigo amiga"]);

const calculatorsSearchText = buildSearchText(["Calculadoras calculadora calcular", "precio por unidad comparar envases packs lavados dosis", "consumo eléctrico electricidad luz kWh vatios cuánto gasta"]);

/** Índice ligero para el buscador global de la barra superior. */
export async function getSearchIndex(): Promise<SearchItem[]> {
  const [deals, favorites] = await Promise.all([getDeals(), getFavorites()]);
  return [
    ...deals.map((d) => ({
      id: d.id,
      productId: d.productId,
      slug: d.product.slug,
      kind: "deal" as const,
      title: d.headline,
      brand: d.product.brand,
      category: d.category.name,
      categoryId: d.categoryId,
      price: d.pricing.price,
      priceChecked: d.pricing.verifiedAt !== null,
      searchText: dealSearchText(d),
    })),
    ...favorites.map((f) => ({
      id: f.id,
      productId: f.productId,
      slug: f.product.slug,
      kind: "favorite" as const,
      title: f.product.name,
      brand: f.product.brand,
      category: f.category.name,
      categoryId: f.categoryId,
      price: null,
      priceChecked: false,
      searchText: favoriteSearchText(f),
    })),
    ...guides.map((g) => ({
      id: `guia-${g.slug}`,
      productId: "",
      slug: g.slug,
      kind: "guide" as const,
      title: g.title,
      brand: null,
      category: g.group ? groupById[g.group].name : "Para cualquier compra",
      categoryId: g.group ? groupById[g.group].categories[0] : "otros",
      price: null,
      priceChecked: false,
      searchText: guideSearchText(g),
    })),
    {
      id: "ideas-para-reyes",
      productId: "",
      slug: "ideas-para-reyes",
      kind: "guide" as const,
      title: REYES_TITLE,
      brand: null,
      category: "Regalos por persona",
      categoryId: "otros",
      price: null,
      priceChecked: false,
      searchText: reyesSearchText,
      path: REYES_PATH,
    },
    {
      id: "calculadoras",
      productId: "",
      slug: "calculadoras",
      kind: "guide" as const,
      title: "Calculadoras: precio por unidad y consumo eléctrico",
      brand: null,
      category: "Para cualquier compra",
      categoryId: "otros",
      price: null,
      priceChecked: false,
      searchText: calculatorsSearchText,
      path: "/calculadoras",
    },
  ];
}

export function withDealFilterFields<T extends DealEntry>(d: T) {
  return { ...d, groupId: groupOf(d.categoryId), searchText: dealSearchText(d) };
}

export function withFavoriteFilterFields<T extends FavoriteEntry>(f: T) {
  return { ...f, groupId: groupOf(f.categoryId), searchText: favoriteSearchText(f) };
}
