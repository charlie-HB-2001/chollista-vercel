"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo } from "react";
import { BookOpen } from "lucide-react";
import { productPath, readingPath } from "@/lib/site";
import { suggestionsFor, wordsInPath } from "@/lib/suggestions";
import type { CategoryId } from "@/lib/types";
import { categoryTone, GroupIcon, groupTone } from "./category-icon";
import { categoryNav } from "./nav-config";
import { ProductIcon } from "./product-icon";
import { useSearchIndex } from "./use-search-index";

const rowClass = "relative flex min-h-14 items-center gap-3 rounded-field border border-line px-3 py-2 transition-colors duration-150 hover:border-line-strong";

/** Por dónde seguir cuando una búsqueda no da nada: lo que se le parece en toda la web y, si no hay, las categorías. */
export function Suggestions({ query }: { query: string }) {
  const { index, load } = useSearchIndex();
  useEffect(load, [load]);
  const items = useMemo(() => (index ? suggestionsFor(query, index) : []), [index, query]);
  if (!index) return null;

  return (
    <section className="mx-auto max-w-2xl pb-10">
      <h2 className="text-heading font-semibold">{items.length ? "Quizá te sirva" : "Mira por categorías"}</h2>
      <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
        {items.length
          ? items.map((item) => {
              const tone = categoryTone(item.categoryId as CategoryId);
              return (
                <li key={item.id} className={rowClass}>
                  <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control ${tone.soft} ${tone.text}`}>
                    {item.kind === "guide" ? <BookOpen size={17} strokeWidth={1.75} aria-hidden /> : <ProductIcon productId={item.productId} categoryId={item.categoryId as CategoryId} size={17} />}
                  </span>
                  <span className="min-w-0">
                    <Link href={item.kind === "guide" ? readingPath(item) : productPath(item)} className="block text-label font-semibold leading-snug [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-field">
                      {item.title}
                    </Link>
                    <span className="block text-caption text-muted">{item.kind === "guide" && !item.path ? "Guía de compra" : item.category}</span>
                  </span>
                </li>
              );
            })
          : categoryNav.map((c) => (
              <li key={c.id} className={rowClass}>
                <GroupIcon id={c.id} size={19} className={`shrink-0 ${groupTone[c.id].text}`} />
                <Link href={c.href} className="text-label font-semibold after:absolute after:inset-0 after:rounded-field">
                  {c.label}
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}

/** Lo mismo en una página que no existe: la dirección suele llevar el nombre de lo que se buscaba. */
export function PathSuggestions() {
  return <Suggestions query={wordsInPath(usePathname())} />;
}
