import { useCallback, useState } from "react";
import type { SearchItem } from "@/lib/search-index";

let request: Promise<SearchItem[]> | null = null;

/** Se pide una vez por visita. Si falla, el siguiente intento lo vuelve a pedir. */
function loadIndex(): Promise<SearchItem[]> {
  request ??= fetch("/buscador.json")
    .then((r) => (r.ok ? (r.json() as Promise<SearchItem[]>) : Promise.reject(new Error(`buscador.json: ${r.status}`))))
    .catch((e: unknown) => {
      request = null;
      throw e;
    });
  return request;
}

/** Productos del buscador: null hasta que llegan, y lista vacía si no se han podido leer. */
export function useSearchIndex() {
  const [index, setIndex] = useState<SearchItem[] | null>(null);
  const load = useCallback(() => {
    loadIndex().then(setIndex, () => setIndex([]));
  }, []);
  return { index, load };
}
