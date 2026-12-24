/** Avisa de que lo que se enseña se parece a lo buscado, pero no coincide. */
export function ApproximateNote({ query }: { query: string }) {
  return (
    <p role="status" className="my-3 text-label text-ink-soft">
      No hay coincidencias exactas con «{query.trim()}». Esto es lo más parecido.
    </p>
  );
}
