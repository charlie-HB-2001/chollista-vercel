import { getSearchIndex } from "@/lib/search-index";

/** Índice del buscador. Va aparte para que las páginas no pesen más con cada producto nuevo. */
export async function GET() {
  return Response.json(await getSearchIndex());
}
