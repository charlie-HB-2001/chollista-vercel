"use client";

import { categoryGroups, type GroupId } from "@/data/category-groups";
import { GroupIcon } from "./category-icon";
import { Chip } from "./ui";

export function GroupChips({ value, onChange, counts }: { value: GroupId | "all"; onChange: (v: GroupId | "all") => void; counts?: Partial<Record<GroupId, number>> }) {
  return (
    <div role="group" aria-label="Filtrar por categoría" className="no-scrollbar -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-0.5 md:mx-0 md:px-0">
      <Chip active={value === "all"} onClick={() => onChange("all")}>
        Todas las categorías
      </Chip>
      {categoryGroups.map((g) => (
        <Chip key={g.id} active={value === g.id} onClick={() => onChange(g.id)} icon={<GroupIcon id={g.id} size={15} />}>
          {g.name}
          {counts && <span className="tabular text-[0.78rem] font-normal opacity-60">{counts[g.id] ?? 0}</span>}
        </Chip>
      ))}
    </div>
  );
}

export function ResultCount({ n, singular, plural }: { n: number; singular: string; plural: string }) {
  return (
    <p className="tabular text-sm text-muted" aria-live="polite">
      {n} {n === 1 ? singular : plural}
    </p>
  );
}
