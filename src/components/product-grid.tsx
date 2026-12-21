import type { ViewMode } from "@/lib/deal-filters";
import type { ProductListing } from "@/lib/listing";
import { ProductCard, ProductRow } from "./product-card";

/**
 * Listado de productos en cuadrícula o en lista. Las tarjetas reservan el marco
 * grande de foto solo si algún producto del listado la tiene. Con `stretch`, una
 * única fila de tres o más ocupa todo el ancho.
 */
export function ProductGrid({ items, view = "grid", stretch = false }: { items: ProductListing[]; view?: ViewMode; stretch?: boolean }) {
  if (view === "list") {
    return (
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-panel">
        {items.map((i) => (
          <li key={i.id}>
            <ProductRow item={i} />
          </li>
        ))}
      </ul>
    );
  }
  const media = items.some((i) => i.product.image) ? "photo" : "tile";
  return (
    <ul className={stretch && items.length >= 3 ? "product-grid-stretch" : "product-grid"}>
      {items.map((i) => (
        <li key={i.id}>
          <ProductCard item={i} media={media} />
        </li>
      ))}
    </ul>
  );
}
