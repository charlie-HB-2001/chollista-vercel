import type { ViewMode } from "@/lib/deal-filters";
import type { ProductListing } from "@/lib/listing";
import { ProductCard, ProductRow } from "./product-card";

const rows = "divide-y divide-line";
/** En móvil los favoritos son filas en las dos vistas: ver FavoriteItem. */
const columns = {
  auto: "md:product-grid",
  home: "md:grid md:grid-cols-2 md:gap-3.5 xl:grid-cols-3",
};

/**
 * Listado de productos en cuadrícula o en lista. Las tarjetas reservan el marco
 * grande de foto solo si algún producto del listado la tiene.
 */
export function ProductGrid({ items, view = "grid", layout = "auto", showCategory, saveOnMobile }: { items: ProductListing[]; view?: ViewMode; layout?: keyof typeof columns; showCategory?: boolean; /** Los favoritos, que en móvil son filas cortas, enseñan también ahí el botón de guardar. */ saveOnMobile?: boolean }) {
  if (view === "list") {
    return (
      <ul className={rows}>
        {items.map((i) => (
          <li key={i.id}>
            <ProductRow item={i} showCategory={showCategory} saveOnMobile={saveOnMobile} />
          </li>
        ))}
      </ul>
    );
  }
  const media = items.some((i) => i.product.image) ? "photo" : "tile";
  const favorites = items.every((i) => i.kind === "favorite");
  return (
    <ul className={favorites ? `max-md:divide-y max-md:divide-line ${columns[layout]}` : "product-grid"}>
      {items.map((i) => (
        <li key={i.id}>
          <ProductCard item={i} media={media} showCategory={showCategory} />
        </li>
      ))}
    </ul>
  );
}
