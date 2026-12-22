import Link from "next/link";
import type { CategoryGroup } from "@/data/category-groups";
import { GroupIcon, groupTone } from "./category-icon";

export function CategoryCard({ group, count }: { group: CategoryGroup; count: number }) {
  return (
    <Link
      href={`/categoria/${group.id}`}
      className="flex h-full items-center gap-2.5 rounded-card border border-line bg-panel p-3 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-hover active:bg-subtle"
    >
      <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-field ${groupTone[group.id].soft} ${groupTone[group.id].text}`}>
        <GroupIcon id={group.id} size={20} />
      </span>
      <span className="min-w-0">
        <span className="block text-label font-semibold leading-tight">{group.name}</span>
        <span className="tabular mt-0.5 block text-caption text-muted">{count} {count === 1 ? "producto" : "productos"}</span>
      </span>
    </Link>
  );
}
