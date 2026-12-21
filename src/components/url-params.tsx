"use client";

import { useSearchParams } from "next/navigation";
import { groupById, type GroupId } from "@/data/category-groups";
import { DealsExplorer, type ExplorerDeal } from "./deals-explorer";
import { FavoritesExplorer, type ExplorerFavorite } from "./favorites-explorer";

function readParams(sp: URLSearchParams) {
  const q = sp.get("q") ?? "";
  const c = sp.get("categoria");
  const group = c && c in groupById ? (c as GroupId) : "all";
  return { query: q, group } as const;
}

/** Lee ?q= y ?categoria= de la URL (p. ej. desde el buscador superior). */
export function DealsFromUrl({ deals }: { deals: ExplorerDeal[] }) {
  const sp = useSearchParams();
  return <DealsExplorer key={sp.toString()} deals={deals} initial={readParams(sp)} />;
}

export function FavoritesFromUrl({ items }: { items: ExplorerFavorite[] }) {
  const sp = useSearchParams();
  return <FavoritesExplorer key={sp.toString()} items={items} initial={readParams(sp)} />;
}
