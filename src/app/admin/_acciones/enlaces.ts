"use server";

import { amazonProductUrl, isValidAsin } from "@/lib/amazon";
import type { Db } from "@/lib/admin/access";
import { allRows } from "@/lib/all-rows";
import { brandFinder } from "@/lib/admin/brands";
import { alikeTo } from "@/lib/admin/completeness";
import { categoryIds, explain, failed, invalid, run } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/forms";
import { LIMITS } from "@/lib/catalog/validators";
import { productPath } from "@/lib/site";
import { checkName, guessCategory, productSlug } from "@/lib/telegram/group-rules";
import { amazonLinksInText, pastedProducts } from "@/lib/telegram/paste";

const MAX_LINKS = 50;
const SOURCE = "Alta en el panel";

/** `blocked`: retirado, en borrador o sin comprobar. Se cambia en su ficha, no aquí. */
export type LinkState = "new" | "listed" | "published" | "blocked";
export interface PreparedLink {
  asin: string;
  /** Dirección de la ficha con la etiqueta de Chollista. */
  url: string;
  name: string;
  /** Marca que se reconoce en el nombre; vacía si ninguna. */
  brand: string;
  categoryId: string;
  state: LinkState;
  productId: string | null;
  /** Otro producto que parece el mismo con distinto ASIN. Sin `productId`, está en esta misma lista. */
  alike: { name: string; productId: string | null } | null;
}
export type PreparedState = ActionState & { items?: PreparedLink[]; unknown?: string[] };
/** Lleva los identificadores para seguir con la ficha y con el mensaje del grupo. */
export interface PublishedLink {
  asin: string;
  path: string;
  productId: string;
  favoriteId: string;
}
export type PublishedState = ActionState & { published?: PublishedLink[] };

/** Lo que el catálogo ya sabe de unas fichas. */
async function knownProducts(db: Db, asins: string[]) {
  const { data, error } = await db.from("products").select("id, slug, name, asin, category_id, status, link_status, favorites(id, status)").in("asin", asins);
  if (error) return { error };
  return {
    products: new Map(
      data.map((p) => {
        const favorite = [p.favorites].flat()[0];
        const state: LinkState = p.status !== "active" || p.link_status === "pending_review" ? "blocked" : !favorite ? "listed" : favorite.status === "published" ? "published" : "blocked";
        return [p.asin!, { ...p, state, favoriteId: favorite?.id }];
      }),
    ),
  };
}

/** Saca de un texto pegado los enlaces de Amazon, cada uno limpio y con la etiqueta propia. No guarda nada ni abre Amazon. */
export async function prepareLinks(_: PreparedState | null, form: FormData): Promise<PreparedState> {
  let result: Pick<PreparedState, "items" | "unknown"> = {};
  const state = await run("editor", form, async ({ db }, f) => {
    const text = f.text("text", { max: 60_000 });
    if (!f.valid) return failed(f.errors.text === "Es obligatorio" ? "Pega primero algún enlace." : "Es demasiado texto. Pégalo en varias veces.");
    const links = amazonLinksInText(text);
    if (links.length === 0) return failed("No hay ningún enlace de Amazon en el texto.");
    if (links.length > MAX_LINKS) return failed(`Hay ${links.length} enlaces. Pega como mucho ${MAX_LINKS} cada vez.`);
    const { products, unknown } = await pastedProducts(links);
    const [known, catalog] = await Promise.all([
      knownProducts(db, products.map((p) => p.asin)),
      allRows((from, to) => db.from("products").select("id, name, brand, asin, status, review_notes").order("id").range(from, to)),
    ]);
    if (known.error) return explain(known.error);
    if (catalog.error || !catalog.data) return failed("No se ha podido leer el catálogo. Vuelve a intentarlo.");
    const findBrand = brandFinder(catalog.data.map((p) => p.brand));
    const brandOf = (name: string | null) => (name && findBrand(name)) || "";
    const alike = alikeTo(products.flatMap(({ asin, name }) => (name && !known.products.has(asin) ? [{ asin, name, brand: brandOf(name) }] : [])), catalog.data);
    result = {
      unknown,
      items: products.map(({ asin, name }) => {
        const current = known.products.get(asin);
        return {
          asin,
          url: amazonProductUrl(asin)!,
          name: current?.name ?? name ?? "",
          brand: brandOf(name),
          categoryId: current?.category_id ?? (name ? guessCategory(name) : "otros"),
          state: current?.state ?? "new",
          productId: current?.id ?? null,
          alike: alike.get(asin) ?? null,
        };
      }),
    };
    return products.length ? { ok: true, message: "" } : failed("Ningún enlace lleva a la ficha de un producto de Amazon España.");
  });
  return { ...state, ...result };
}

/** Publica en Favoritos los productos marcados. Si un nombre no vale, no publica ninguno. */
export async function publishLinks(_: PublishedState | null, form: FormData): Promise<PublishedState> {
  const published: PublishedLink[] = [];
  const state = await run("editor", form, async ({ db }, f) => {
    const asins = [...new Set(f.raw("asins").split(","))].filter((a) => isValidAsin(a) && f.checked(`publish_${a}`));
    if (asins.length === 0) return failed("Marca al menos un producto.");
    if (asins.length > MAX_LINKS) return failed(`Publica como mucho ${MAX_LINKS} cada vez.`);
    const [categories, known] = await Promise.all([categoryIds(db), knownProducts(db, asins)]);
    if (known.error) return explain(known.error);

    const wanted = asins.map((asin) => {
      const current = known.products.get(asin);
      if (current) return { asin, current, name: current.name, brand: null, slug: current.slug, category_id: current.category_id };
      const check = checkName(f.raw(`name_${asin}`));
      if (!check.ok) f.fail(`name_${asin}`, check.reason === "topic" ? "Es un tema que no se publica en Chollista" : "Solo el nombre: al menos dos palabras, sin precio, enlaces ni preguntas");
      const name = check.ok ? check.name : "";
      return { asin, current, name, brand: f.optional(`brand_${asin}`, { max: LIMITS.brand, isPublic: true }), slug: productSlug(name || null, asin) ?? "", category_id: f.oneOf(`category_${asin}`, categories) };
    });
    if (!f.valid) return invalid(f);

    const last = await db.from("favorites").select("sort_order").eq("origin", "editorial").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    if (last.error) return explain(last.error);
    let order = last.data?.sort_order ?? 0;

    const problems: string[] = [];
    for (const { asin, current, name, brand, slug, category_id } of wanted) {
      if (current?.state === "published") {
        published.push({ asin, path: productPath({ slug }), productId: current.id, favoriteId: current.favoriteId! });
        continue;
      }
      if (current?.state === "blocked") {
        problems.push(`«${name}» está retirado o sin comprobar: se cambia en su ficha.`);
        continue;
      }
      let id = current?.id;
      if (!id) {
        const today = new Date().toISOString().slice(0, 10);
        const created = await db
          .from("products")
          .insert({
            slug, name, brand, category_id, asin,
            description: "Lo hemos elegido en Amazon. Consulta allí su precio, sus características y las opiniones.",
            status: "active", link_status: "resolved", source_type: "import", source_reference: SOURCE,
            verification_method: "link_resolution", verified_on: today, verification_reference: SOURCE,
          })
          .select("id")
          .single();
        if (created.error) {
          problems.push(`«${name}»: ${explain(created.error).message}`);
          continue;
        }
        id = created.data.id;
      }
      const favorite = await db.from("favorites").insert({ product_id: id, category_id, sort_order: ++order, status: "published", published_at: new Date().toISOString() }).select("id").single();
      if (favorite.error) problems.push(`«${name}»: ${explain(favorite.error).message}`);
      else published.push({ asin, path: productPath({ slug }), productId: id, favoriteId: favorite.data.id });
    }
    const count = published.length === 1 ? "1 producto publicado en Favoritos." : `${published.length} productos publicados en Favoritos.`;
    // Con algo publicado la web tiene que actualizarse aunque otro haya fallado.
    return { ok: published.length > 0, message: [...(published.length ? [count] : []), ...problems].join(" ") };
  });
  return { ...state, published };
}
