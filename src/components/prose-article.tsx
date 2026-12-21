/** Contenedor de las páginas de texto: transparencia, aviso legal y privacidad. */
export function ProseArticle({ children }: { children: React.ReactNode }) {
  return (
    <article className="max-w-3xl divide-y divide-line rounded-panel border border-line bg-panel px-6 text-body text-ink-soft md:px-8 [&>section]:py-6 [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_h2]:text-heading [&_h2]:font-semibold [&_h2]:tracking-[-0.01em] [&_h2]:text-ink [&_p]:mt-3">
      {children}
    </article>
  );
}
