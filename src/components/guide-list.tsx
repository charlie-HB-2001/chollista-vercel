import Link from "next/link";
import { BookOpen } from "lucide-react";
import { guidePath, type Guide } from "@/data/guides";
import { accessCardClass, accessGridClass, accessIconClass } from "./access-card";
import { GroupIcon, groupTone } from "./category-icon";

/** Accesos a guías. `compact` deja solo el título, para acompañar a otra página. La categoría la dice el título que llevan encima. */
export function GuideList({ guides, compact = false }: { guides: Guide[]; compact?: boolean }) {
  return (
    <ul className={accessGridClass}>
      {guides.map((g) => {
        const tone = g.group ? groupTone[g.group] : { text: "text-accent-strong", soft: "bg-accent-soft" };
        return (
          <li key={g.slug} className={accessCardClass}>
            <span className={`${accessIconClass} ${tone.soft} ${tone.text}`}>
              {g.group ? <GroupIcon id={g.group} size={20} /> : <BookOpen size={20} strokeWidth={1.75} aria-hidden />}
            </span>
            <div className="min-w-0">
              <h3 className="text-body font-semibold">
                <Link href={guidePath(g)} className="after:absolute after:inset-0 after:rounded-card">
                  {g.title}
                </Link>
              </h3>
              {!compact && <p className="mt-2 text-body text-muted">{g.description}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
