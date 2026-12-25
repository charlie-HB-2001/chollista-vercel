/** Supabase entrega como mucho 1000 filas por petición y no avisa de que faltan más. */
const PAGE = 1000;

interface Answer<T, E> {
  data: T[] | null;
  error: E | null;
}

/**
 * Lee una tabla entera, de 1000 en 1000. La consulta tiene que ordenar por algo que no se
 * repita (el identificador al final basta): si no, una fila podría salir dos veces y otra ninguna.
 */
export async function allRows<T, E>(page: (from: number, to: number) => PromiseLike<Answer<T, E>>): Promise<Answer<T, E>> {
  const all: T[] = [];
  for (;;) {
    const { data, error } = await page(all.length, all.length + PAGE - 1);
    if (error || !data) return { data: null, error };
    all.push(...data);
    if (data.length < PAGE) return { data: all, error: null };
  }
}
