"use client";

import { useSearchParams } from "next/navigation";
import { groupById, type GroupId } from "@/data/category-groups";
import { DealsExplorer, type ExplorerDeal } from "./deals-explorer";
import { FavoritesExplorer, type ExplorerFavorite } from "./favorites-explorer";

function readParams(sp: URLSearchParams) {
  const q = sp.get("q") ?? "";
  const c = sp.get("categoria");
  const group = c && Object.hasOwn(groupById, c) ? (c as GroupId) : "all";
  return { query: q, group } as const;
}

/** Todos los filtros de Chollos se leen de la URL y se guardan en ella. */
export function DealsFromUrl({ deals }: { deals: ExplorerDeal[] }) {
  const sp = useSearchParams();
  return <DealsExplorer deals={deals} urlQuery={sp.toString()} />;
}

/** Lee ?q= y ?categoria= de la URL (p. ej. desde el buscador superior). */
export function FavoritesFromUrl({ items }: { items: ExplorerFavorite[] }) {
  const sp = useSearchParams();
  return <FavoritesExplorer key={sp.toString()} items={items} initial={readParams(sp)} />;
}
