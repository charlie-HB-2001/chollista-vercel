/**
 * El número principal de una pantalla: uno como mucho (docs/COMPONENTES.md, «Letra»). La cifra entera va grande y lo que la
 * acompaña (decimales, unidad o la palabra «días»), pequeño y en gris. Sin cifra al principio, o con dos, queda como un título.
 */
export function MainNumber({ value, className = "" }: { value: string; className?: string }) {
  const [, whole, rest] = value.match(/^([\d.]+)(\D.*)?$/) ?? [];
  if (!whole || / a \d/.test(value)) return <span className={`tabular block text-heading font-semibold ${className}`}>{value}</span>;
  return (
    <span className={`tabular block ${className}`}>
      <span className="text-display font-medium">{whole}</span>
      {rest && <span className="inline-block whitespace-pre text-heading font-medium text-muted">{rest}</span>}
    </span>
  );
}
