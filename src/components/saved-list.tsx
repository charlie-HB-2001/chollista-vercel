"use client";

import Link from "next/link";
import { useState } from "react";
import type { ProductListing } from "@/lib/listing";
import { clearSaved, useSaved } from "@/lib/saved";
import { MAX_SHARED, sharedListPath } from "@/lib/shared-list";
import { buttonClass } from "./button";
import { ProductGrid } from "./product-grid";
import { ShareButton } from "./share-button";
import { EmptyState } from "./states";
import { UnverifiedNote } from "./unverified-note";

/** Productos guardados en este navegador. `items` es todo el catálogo: el servidor no sabe cuáles son. */
export function SavedList({ items }: { items: ProductListing[] }) {
  const saved = useSaved();
  const [asking, setAsking] = useState(false);
  if (saved === null) return <p className="py-10 text-body text-muted">Cargando tu lista…</p>;

  const found = saved.flatMap((id) => items.find((i) => i.product.id === id) ?? []);
  const gone = saved.length - found.length;

  if (saved.length === 0) {
    return (
      <EmptyState
        title="Todavía no has guardado nada"
        text="Pulsa el marcador de cualquier producto y lo tendrás aquí la próxima vez."
        action={
          <div className="flex gap-2">
            <Link href="/favoritos" className={buttonClass()}>Ver Favoritos</Link>
            <Link href="/chollos" className={buttonClass({ variant: "soft" })}>Ver Chollos</Link>
          </div>
        }
      />
    );
  }

  return (
    <section>
      <h2 className="sr-only">Productos guardados</h2>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p className="tabular text-label text-ink-soft" aria-live="polite">
          {found.length} {found.length === 1 ? "producto" : "productos"}
        </p>
        {asking ? (
          <span className="flex items-center gap-2">
            <span className="text-label text-ink-soft">¿Quitar todos?</span>
            <button type="button" onClick={() => { setAsking(false); clearSaved(); }} className={buttonClass({ size: "sm" })}>Sí, vaciar</button>
            <button type="button" onClick={() => setAsking(false)} className={buttonClass({ size: "sm", variant: "ghost" })}>Cancelar</button>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            {found.length > 0 && <ShareButton label="Compartir lista" title="Mi lista de productos en Chollista" path={sharedListPath(found.map((i) => i.product.slug))} />}
            <button type="button" onClick={() => setAsking(true)} className={buttonClass({ size: "sm", variant: "ghost" })}>Vaciar la lista</button>
          </span>
        )}
      </div>
      {found.length > MAX_SHARED && <p className="text-label text-muted">Al compartirla se envían los {MAX_SHARED} últimos que has guardado.</p>}
      {gone > 0 && <p className="text-label text-muted">{gone === 1 ? "Un producto que guardaste ya no está" : `${gone} productos que guardaste ya no están`} en Chollista.</p>}
      <UnverifiedNote deals={found.flatMap((i) => (i.kind === "deal" && i.pricing ? [{ pricing: i.pricing }] : []))} />
      <ProductGrid items={found} view="list" saveOnMobile />
    </section>
  );
}
