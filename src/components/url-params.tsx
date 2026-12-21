"use client";

import { useSearchParams } from "next/navigation";
import { DealsExplorer, type ExplorerDeal } from "./deals-explorer";
import { FavoritesExplorer, type ExplorerFavorite } from "./favorites-explorer";

/** Todos los filtros de los listados se leen de la URL y se guardan en ella. */
export function DealsFromUrl({ deals }: { deals: ExplorerDeal[] }) {
  return <DealsExplorer deals={deals} urlQuery={useSearchParams().toString()} />;
}

export function FavoritesFromUrl({ items }: { items: ExplorerFavorite[] }) {
  return <FavoritesExplorer items={items} urlQuery={useSearchParams().toString()} />;
}
