import Link from "next/link";
import { BookOpen } from "lucide-react";
import { guidePath, type Guide } from "@/data/guides";
import { GroupIcon, groupTone } from "./category-icon";

/** Accesos a guías. `compact` deja solo el título, para acompañar a otra página. La categoría la dice el título que llevan encima. */
export function GuideList({ guides, compact = false }: { guides: Guide[]; compact?: boolean }) {
  return (
    <ul className="filas-iguales gap-4 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
      {guides.map((g) => {
        const tone = g.group ? groupTone[g.group] : { text: "text-accent-strong", soft: "bg-accent-soft" };
        return (
          <li key={g.slug} className="relative flex gap-4 rounded-card border border-line relleno-4 transition-colors duration-150 hover:border-line-strong">
            <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-field ${tone.soft} ${tone.text}`}>
              {g.group ? <GroupIcon id={g.group} size={20} /> : <BookOpen size={20} strokeWidth={1.75} aria-hidden />}
            </span>
            <div className="min-w-0">
              <h3 className="text-body font-semibold">
                <Link href={guidePath(g)} className="after:absolute after:inset-0 after:rounded-card">
                  {g.title}
                </Link>
              </h3>
              {!compact && <p className="mt-2 text-label leading-6 text-muted">{g.description}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
