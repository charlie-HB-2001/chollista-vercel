import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Task } from "@/lib/admin/attention";
import { Empty } from "./ui";

/** Lista de pendientes. Se puede pulsar la fila entera. */
export function TaskList({ title, tasks, empty, urgent = false }: { title: string; tasks: Task[]; empty: string; urgent?: boolean }) {
  return (
    <section className="min-w-0">
      <h2 className="mb-3 text-heading font-semibold">{title}</h2>
      {tasks.length === 0 ? <Empty>{empty}</Empty> : (
        <ul aria-label={title} className="divide-y divide-line overflow-hidden rounded-card border border-line bg-panel">
          {tasks.map((t) => (
            <li key={t.title}>
              <Link href={t.href} className="flex items-center gap-3 px-4 py-3 hover:bg-hover">
                <span aria-hidden className={`size-2 shrink-0 rounded-full ${urgent ? "bg-warning" : "bg-line-strong"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium">{t.title}</span>
                  <span className="block text-caption text-muted">{t.why}</span>
                </span>
                <ChevronRight size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
