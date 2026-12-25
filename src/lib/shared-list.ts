/**
 * Lista de productos que se comparte con un enlace. Va detrás de la almohadilla, que el
 * navegador no envía al servidor: Chollista no sabe qué listas se comparten ni las guarda.
 */
export const MAX_SHARED = 30;

/** El punto no aparece nunca en la dirección de una ficha y ninguna aplicación lo codifica. */
export const sharedListPath = (slugs: readonly string[]) => `/lista#${slugs.slice(0, MAX_SHARED).join(".")}`;

/** Lee la parte de detrás de la almohadilla. Puede llegar cortada o escrita a mano. */
export function parseSharedList(hash: string): string[] {
  const slugs = hash.replace(/^#/, "").split(".").filter((s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s));
  return [...new Set(slugs)].slice(0, MAX_SHARED);
}
