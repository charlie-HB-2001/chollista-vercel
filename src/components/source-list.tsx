import { ExternalLink } from "lucide-react";
import type { GuideSource } from "@/data/guides";

/** De dónde salen los datos de una guía o de una ficha. */
export function SourceList({ sources }: { sources: GuideSource[] }) {
  return (
    <ul className="mt-3 space-y-2 text-label">
      {sources.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noopener" className="inline-flex items-start gap-1.5 py-1 font-medium text-accent-strong hover:underline">
            <span>
              {s.publisher}: {s.title}
              <span className="sr-only"> (se abre en una pestaña nueva)</span>
            </span>
            <ExternalLink size={14} strokeWidth={1.75} className="mt-1 shrink-0" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
