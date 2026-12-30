import { ExternalLink } from "lucide-react";
import type { GuideSource } from "@/data/guides";

/** De dónde salen los datos de una guía o de una ficha. */
export function SourceList({ sources }: { sources: GuideSource[] }) {
  return (
    <ul className="mt-4 space-y-1 text-label">
      {sources.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noopener" className="inline-flex items-start gap-2 py-1 font-medium leading-6 text-accent-strong hover:underline">
            <span>
              {s.publisher}: {s.title}
              <span className="sr-only"> (se abre en una pestaña nueva)</span>
            </span>
            <ExternalLink size={16} strokeWidth={1.75} className="h-6 shrink-0" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
