import type { GroupId } from "@/data/category-groups";

/** Un trozo de texto. Los enlaces internos se escriben [así](/ruta); no se admite otro formato. */
export type GuideBlock =
  | { p: string }
  | { list: string[] }
  | { steps: string[] }
  /** Aviso destacado. */
  | { note: string }
  | { table: { caption: string; head: string[]; rows: string[][] } };

export interface GuideSource {
  /** Quién lo publica: un organismo, el fabricante o una organización de consumidores. */
  publisher: string;
  title: string;
  url: string;
}

/**
 * Guía de compra o de uso. Reglas en docs/GUIAS.md: redacción propia, todos los datos salen
 * de `sources`, sin precios, valoraciones ni frases que den a entender que se ha probado algo.
 */
export interface Guide {
  slug: string;
  /** Encabezado de la página. */
  title: string;
  /** Título para buscadores. La web añade « · Chollista». */
  metaTitle: string;
  /** Resumen para buscadores y para el índice de guías. */
  description: string;
  /** Categoría en la que se anuncia; null si vale para cualquier compra. */
  group: GroupId | null;
  /** Lo que quiere saber quien llega, en dos o tres frases. */
  answer: string;
  sections: { title: string; blocks: GuideBlock[] }[];
  /** Productos del catálogo relacionados. Los que se retiren dejan de salir solos: el texto no puede depender de ellos. */
  products: { slug: string; why: string }[];
  sources: GuideSource[];
  publishedAt: string;
  /** Última vez que se contrastó con las fuentes. */
  reviewedAt: string;
}
