import Link from "next/link";
import type { CategoryGroup } from "@/data/category-groups";
import { GroupIcon, groupTone } from "./category-icon";

export function CategoryCard({ group, count }: { group: CategoryGroup; count: number }) {
  const tone = groupTone[group.id];
  return (
    <Link
      href={`/categoria/${group.id}`}
      className={`flex h-full min-h-14 items-center gap-2.5 rounded-field border border-transparent px-3 py-2 transition-colors duration-150 hover:border-current ${tone.soft} ${tone.text}`}
    >
      <GroupIcon id={group.id} size={20} className="shrink-0" />
      <span className="min-w-0 flex-1 text-label font-semibold leading-tight text-ink">{group.name}</span>
      <span className="tabular text-label text-ink-soft">
        {count}
        <span className="sr-only"> {count === 1 ? "producto" : "productos"}</span>
      </span>
    </Link>
  );
}
