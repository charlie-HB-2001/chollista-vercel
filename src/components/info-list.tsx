import Link from "next/link";

/** Lista simple: todo lo que no es el dato principal de la pantalla. */
export function InfoList({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <ul className={`divide-y divide-line border-y border-line ${className}`}>{children}</ul>;
}

/** Icono de línea, nombre a la izquierda y valor a la derecha. Con `href`, la fila entera es el enlace. */
export function InfoRow({ icon, label, value, text, href, titleAs: Title = "span" }: { icon: React.ReactNode; label: string; value?: React.ReactNode; text?: string; href?: string; titleAs?: "span" | "h2" | "h3" }) {
  return (
    <li className={`relative flex min-h-13 items-center gap-3.5 py-2.5 text-body ${href ? "transition-colors duration-150 hover:bg-subtle" : ""}`}>
      <span className="shrink-0 text-ink-soft">{icon}</span>
      <span className="min-w-0 flex-1">
        <Title className="block font-medium leading-snug text-ink">
          {href ? (
            <Link href={href} className="after:absolute after:inset-0">
              {label}
            </Link>
          ) : (
            label
          )}
        </Title>
        {text && <span className="mt-0.5 block text-label text-muted">{text}</span>}
      </span>
      {value !== undefined && <span className="tabular max-w-[50%] text-right text-label leading-snug text-ink-soft">{value}</span>}
    </li>
  );
}
