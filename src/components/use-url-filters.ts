"use client";

import { useEffect, useRef, useState } from "react";

/** Cómo se leen y se escriben los filtros de un listado. Debe ser una constante, no crearse en cada render. */
export interface UrlFilterCodec<T> {
  fromParams: (params: URLSearchParams) => T;
  toParams: (filters: T, current: URLSearchParams) => URLSearchParams;
}

/**
 * Los filtros se aplican al momento y se copian en la URL (?q=, ?categoria=…),
 * para que se conserven al volver atrás, recargar o compartir el enlace.
 */
export function useUrlFilters<T>(urlQuery: string, codec: UrlFilterCodec<T>) {
  const [filters, setFilters] = useState<T>(() => codec.fromParams(new URLSearchParams(urlQuery)));
  /** Parámetros de la URL que ya refleja el estado. */
  const applied = useRef(urlQuery);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Navegación ajena a este componente: buscador de la cabecera, menú, atrás o adelante.
  useEffect(() => {
    if (urlQuery === applied.current) return;
    // Next.js avisa con retraso: puede ser una escritura propia ya superada por otra.
    if (new URLSearchParams(window.location.search).toString() === applied.current) return;
    clearTimeout(timer.current);
    applied.current = urlQuery;
    setFilters(codec.fromParams(new URLSearchParams(urlQuery)));
  }, [urlQuery, codec]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const update = (next: T, delay = 0) => {
    setFilters(next);
    clearTimeout(timer.current);
    const write = () => {
      const params = codec.toParams(next, new URLSearchParams(window.location.search)).toString();
      applied.current = params;
      window.history.replaceState(null, "", params ? `?${params}` : window.location.pathname);
    };
    if (delay) timer.current = setTimeout(write, delay);
    else write();
  };

  return { filters, update };
}

/** Espera antes de copiar en la URL lo que se escribe en el buscador. */
export const URL_DELAY_MS = 200;

/** Búsqueda escrita en la cabecera, que puede ser más reciente que la que conoce el listado. */
export const currentQuery = () => new URLSearchParams(window.location.search).get("q") ?? "";
