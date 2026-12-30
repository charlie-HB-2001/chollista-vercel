/**
 * El número principal de una pantalla: uno como mucho (docs/COMPONENTES.md, «Letra»). La cifra entera va grande y lo que la
 * acompaña (decimales, unidad o la palabra «días»), pequeño y en gris. Sin cifra al principio, o con dos, queda como un título.
 */
export function MainNumber({ value, className = "" }: { value: string; className?: string }) {
  const [, whole, rest] = value.match(/^([\d.]+)(\D.*)?$/) ?? [];
  if (!whole || / a \d/.test(value)) return <span className={`tabular block text-heading font-semibold ${className}`}>{value}</span>;
  return (
    <span className={`tabular block ${className}`}>
      <span className="-ml-1 text-display font-medium">{whole}</span>
      {/* Desde mil, la unidad va más pequeña para que quepa en un móvil; si aun así no cabe, baja entera de línea. */}
      {rest && <span className={`inline-block whitespace-pre font-medium text-muted ${whole.length > 3 ? "text-body" : "text-heading"}`}>{rest}</span>}
    </span>
  );
}
