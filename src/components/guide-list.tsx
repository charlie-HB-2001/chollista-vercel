import Link from "next/link";
import { BookOpen } from "lucide-react";
import { groupById } from "@/data/category-groups";
import { guidePath, type Guide } from "@/data/guides";
import { GroupIcon, groupTone } from "./category-icon";

/** Accesos a guías. `compact` deja solo el título, para acompañar a otra página. */
export function GuideList({ guides, compact = false, level = 3 }: { guides: Guide[]; compact?: boolean; level?: 2 | 3 }) {
  const Heading = `h${level}` as const;
  return (
    <ul className="grid gap-2.5 md:grid-cols-2 md:gap-3.5 xl:grid-cols-3">
      {guides.map((g) => {
        const tone = g.group ? groupTone[g.group] : { text: "text-accent-strong", soft: "bg-accent-soft" };
        return (
          <li key={g.slug} className="relative flex gap-3 rounded-card border border-line p-4 transition-colors duration-150 hover:border-line-strong">
            <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-field ${tone.soft} ${tone.text}`}>
              {g.group ? <GroupIcon id={g.group} size={19} /> : <BookOpen size={19} strokeWidth={1.75} aria-hidden />}
            </span>
            <div className="min-w-0">
              {!compact && <p className="text-caption text-muted">{g.group ? groupById[g.group].name : "Para cualquier compra"}</p>}
              <Heading className="text-body font-semibold leading-snug">
                <Link href={guidePath(g)} className="after:absolute after:inset-0 after:rounded-card">
                  {g.title}
                </Link>
              </Heading>
              {!compact && <p className="mt-1 text-label text-muted">{g.description}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
