/** Contenedor de las páginas de texto: transparencia, aviso legal y privacidad. */
export function ProseArticle({ children }: { children: React.ReactNode }) {
  return (
    <article className="divide-y divide-line border-t border-line text-body text-ink-soft [&>section]:py-6 [&_a]:font-medium [&_a]:text-accent-strong [&_a]:underline [&_h2]:text-heading [&_h2]:font-semibold [&_h2]:text-ink [&_li]:max-w-3xl [&_p]:mt-4 [&_p]:max-w-3xl">
      {children}
    </article>
  );
}
