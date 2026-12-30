"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpen, CornerDownLeft, Search } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { byRelevance, createSearch } from "@/lib/search";
import type { SearchItem } from "@/lib/search-index";
import { productPath, readingPath } from "@/lib/site";
import type { CategoryId } from "@/lib/types";
import { categoryTone } from "./category-icon";
import { ProductIcon } from "./product-icon";
import { SearchField, shortcutHint } from "./search-field";
import { useSearchIndex } from "./use-search-index";
import { useSearchShortcut } from "./use-search-shortcut";

type Option = { key: string; href: string; label: string; sub: string; kind: SearchItem["kind"] | "all"; item?: SearchItem };

/** Buscador de toda la web, con resultados al instante y manejo completo con teclado. */
export function SearchBar({ onDone, inset }: { onDone?: () => void; inset?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const { index, load } = useSearchIndex();
  useSearchShortcut(inputRef);

  const { options, approximate } = useMemo<{ options: Option[]; approximate: boolean }>(() => {
    const q = query.trim();
    if (!q) return { options: [], approximate: false };
    const products = (index ?? []).filter((i) => i.kind !== "guide");
    const search = createSearch(q, products.map((i) => i.searchText));
    const hits = byRelevance(products.filter((i) => search.matches(i.searchText)), search);
    const deals = hits.filter((h) => h.kind === "deal").slice(0, 4);
    const favs = hits.filter((h) => h.kind === "favorite").slice(0, 5);
    // Las guías se buscan aparte, para que sus palabras no cambien qué productos salen, y solo si coinciden de verdad.
    const allGuides = (index ?? []).filter((i) => i.kind === "guide");
    const guideSearch = createSearch(q, allGuides.map((i) => i.searchText));
    const guides = guideSearch.approximate ? [] : byRelevance(allGuides.filter((i) => guideSearch.matches(i.searchText)), guideSearch).slice(0, 3);
    const enc = encodeURIComponent(q);
    // Sin nada parecido, buscar lo mismo en Chollos o en Favoritos tampoco da nada.
    if (index?.length && hits.length + guides.length === 0) {
      return { approximate: false, options: [
        { key: "favorites", kind: "all", href: "/favoritos", label: "Ver todos los favoritos", sub: "" },
        { key: "guides", kind: "all", href: "/guias", label: "Ver las guías de compra", sub: "" },
      ] };
    }
    return { approximate: search.approximate && hits.length > 0, options: [
      ...deals.map((d) => ({ key: d.id, kind: "deal" as const, href: productPath(d), label: d.title, sub: d.category, item: d })),
      ...favs.map((f) => ({ key: f.id, kind: "favorite" as const, href: productPath(f), label: f.title, sub: [f.brand, f.category].filter(Boolean).join(" · "), item: f })),
      ...guides.map((g) => ({ key: g.id, kind: "guide" as const, href: readingPath(g), label: g.title, sub: g.category, item: g })),
      { key: "all-deals", kind: "all" as const, href: `/chollos?q=${enc}`, label: `Buscar «${q}» en Chollos`, sub: "" },
      { key: "all-favs", kind: "all" as const, href: `/favoritos?q=${enc}`, label: `Buscar «${q}» en Favoritos`, sub: "" },
    ] };
  }, [index, query]);

  const open = focused && query.trim() !== "";
  const go = (href: string) => {
    router.push(href);
    setFocused(false);
    inputRef.current?.blur();
    onDone?.();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % options.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + options.length) % options.length); }
    else if (e.key === "Enter") { e.preventDefault(); const o = options[active]; if (o) go(o.href); }
    else if (e.key === "Escape") { setQuery(""); inputRef.current?.blur(); }
  };

  const hasResults = options.some((o) => o.kind !== "all");
  const group = (kind: SearchItem["kind"], title: string) => {
    const rows = options.map((o, i) => ({ o, i })).filter(({ o }) => o.kind === kind);
    if (!rows.length) return null;
    return (
      <div className="py-2">
        <p className="px-4 pb-1 pt-2 text-caption font-medium text-muted">{title}</p>
        {rows.map(({ o, i }) => (
          <Link
            key={o.key}
            id={`${listId}-${i}`}
            href={o.href}
            role="option"
            aria-selected={active === i}
            onMouseEnter={() => setActive(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => { e.preventDefault(); go(o.href); }}
            className={`mx-2 flex items-center gap-4 rounded-control px-2 py-2 ${active === i ? "bg-accent-softer" : ""}`}
          >
            <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control ${categoryTone(o.item!.categoryId as CategoryId).soft} ${categoryTone(o.item!.categoryId as CategoryId).text}`}>
              {kind === "guide" ? <BookOpen size={16} strokeWidth={1.75} aria-hidden /> : <ProductIcon productId={o.item!.productId} categoryId={o.item!.categoryId as CategoryId} size={16} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-label font-medium text-ink">{o.label}</span>
              <span className="block truncate text-caption text-muted">{o.sub}</span>
            </span>
            {o.item?.price != null && (
              <span className="text-right text-ink-soft">
                <span className="tabular block text-label font-medium">{formatPrice(o.item.price)}</span>
                {!o.item.priceChecked && <span className="block text-caption">sin verificar</span>}
              </span>
            )}
            {active === i && <CornerDownLeft size={16} strokeWidth={1.75} className="text-muted" aria-hidden />}
          </Link>
        ))}
      </div>
    );
  };

  return (
    <div className="relative w-full">
      <SearchField
        ref={inputRef}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label="Buscar productos, marcas y ofertas"
        placeholder="Buscar productos, marcas y ofertas"
        value={query}
        onValue={(v) => { setQuery(v); setActive(0); }}
        data-autofocus
        onFocus={() => {
          setFocused(true);
          load();
        }}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        hint={shortcutHint}
        attached={open}
        inset={inset}
      />

      {open && (
        <div id={listId} role="listbox" aria-label="Resultados" className="absolute inset-x-0 top-full z-50 max-h-[70vh] animate-pop-in overflow-y-auto rounded-b-field border border-t-0 border-line-field bg-panel pb-2 shadow-pop">
          {hasResults && approximate && <p className="px-4 pt-4 text-label text-muted">No hay coincidencias exactas. Quizá buscabas:</p>}
          {!hasResults && <p className="px-6 py-4 text-label text-muted">{!index ? "Buscando…" : index.length === 0 ? "No se han podido cargar los resultados. Prueba en Chollos o Favoritos." : `No tenemos nada que coincida con «${query.trim()}».`}</p>}
          {group("deal", "Chollos")}
          {group("favorite", "Favoritos")}
          {group("guide", "Guías de compra")}
          <div className="mx-2 border-t border-line pt-2">
            {options.map((o, i) =>
              o.kind === "all" ? (
                <Link
                  key={o.key}
                  id={`${listId}-${i}`}
                  href={o.href}
                  role="option"
                  aria-selected={active === i}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => { e.preventDefault(); go(o.href); }}
                  className={`flex items-center gap-4 rounded-control px-2 py-2 text-label text-ink-soft ${active === i ? "bg-accent-softer text-ink" : ""}`}
                >
                  <Search size={16} strokeWidth={1.75} className="ml-2 text-muted" aria-hidden />
                  <span className="flex-1">{o.label}</span>
                  <ArrowRight size={16} strokeWidth={1.75} className="text-muted" aria-hidden />
                </Link>
              ) : null,
            )}
          </div>
        </div>
      )}
    </div>
  );
}
