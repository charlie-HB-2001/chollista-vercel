"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import type { ProductListing } from "@/lib/listing";
import { saveAll, useSaved } from "@/lib/saved";
import { parseSharedList } from "@/lib/shared-list";
import { buttonClass } from "./button";
import { ProductGrid } from "./product-grid";
import { EmptyState } from "./states";
import { UnverifiedNote } from "./unverified-note";

const subscribe = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

/** Lista que alguien ha compartido. `items` es todo el catálogo: el servidor no recibe cuáles son. */
export function SharedList({ items }: { items: ProductListing[] }) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  const slugs = useMemo(() => (hash === null ? null : parseSharedList(hash)), [hash]);
  const saved = useSaved();
  if (slugs === null || saved === null) return <p className="py-10 text-body text-muted">Cargando la lista…</p>;

  const found = slugs.flatMap((slug) => items.find((i) => i.product.slug === slug) ?? []);
  if (found.length === 0) {
    return (
      <EmptyState
        title="Esta lista está vacía"
        text="Puede que el enlace haya llegado cortado o que sus productos ya no estén en Chollista. Pide que te lo envíen otra vez."
        action={<Link href="/favoritos" className={buttonClass()}>Ver Favoritos</Link>}
      />
    );
  }

  const gone = slugs.length - found.length;
  const missing = found.map((i) => i.product.id).filter((id) => !saved.includes(id));
  return (
    <section>
      <h2 className="sr-only">Productos de la lista</h2>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p className="tabular text-label text-ink-soft">
          {found.length} {found.length === 1 ? "producto" : "productos"}
        </p>
        <button type="button" disabled={missing.length === 0} onClick={() => saveAll(missing)} className={buttonClass({ size: "sm", variant: "outline" })}>
          {missing.length ? <Bookmark size={16} strokeWidth={1.75} aria-hidden /> : <BookmarkCheck size={16} strokeWidth={1.75} aria-hidden />}
          <span aria-live="polite">{missing.length ? "Guardar en mi lista" : "En tu lista"}</span>
        </button>
      </div>
      {gone > 0 && <p className="text-label text-muted">{gone === 1 ? "Un producto de la lista ya no está" : `${gone} productos de la lista ya no están`} en Chollista.</p>}
      <UnverifiedNote deals={found.flatMap((i) => (i.kind === "deal" && i.pricing ? [{ pricing: i.pricing }] : []))} />
      <ProductGrid items={found} view="list" saveOnMobile />
    </section>
  );
}
