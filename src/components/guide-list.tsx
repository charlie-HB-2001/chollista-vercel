import { BookOpen } from "lucide-react";
import { groupById } from "@/data/category-groups";
import { guidePath, type Guide } from "@/data/guides";
import { GroupIcon } from "./category-icon";
import { InfoList, InfoRow } from "./info-list";

/** Accesos a guías. `compact` deja solo el título; `showGroup` añade la categoría, si no la dice ya el título de encima. */
export function GuideList({ guides, compact = false, showGroup = false }: { guides: Guide[]; compact?: boolean; showGroup?: boolean }) {
  return (
    <InfoList>
      {guides.map((g) => (
        <InfoRow
          key={g.slug}
          href={guidePath(g)}
          icon={g.group ? <GroupIcon id={g.group} size={20} strokeWidth={1.5} /> : <BookOpen size={20} strokeWidth={1.5} aria-hidden />}
          label={g.title}
          text={compact ? undefined : g.description}
          value={showGroup && g.group ? groupById[g.group].name : undefined}
          titleAs="h3"
        />
      ))}
    </InfoList>
  );
}
