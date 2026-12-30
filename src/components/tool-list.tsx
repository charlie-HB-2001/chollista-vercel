import Link from "next/link";
import { Gift, Scale, ScanSearch, Thermometer, Zap, type LucideIcon } from "lucide-react";
import { toolPath, type Tool } from "@/data/tools";
import { accessCardClass, accessGridClass, accessIconClass } from "./access-card";

const icons: Record<Tool["slug"], { Icon: LucideIcon; tone: string }> = {
  "detector-dropshipping": { Icon: ScanSearch, tone: "bg-cuidado-soft text-cuidado" },
  "consumo-electrico": { Icon: Zap, tone: "bg-tecnologia-soft text-tecnologia" },
  "potencia-por-metro-cuadrado": { Icon: Thermometer, tone: "bg-cocina-soft text-cocina" },
  "amigo-invisible": { Icon: Gift, tone: "bg-belleza-soft text-belleza" },
  "precio-por-unidad": { Icon: Scale, tone: "bg-hogar-soft text-hogar" },
};

export const toolTone = (tool: Pick<Tool, "slug">) => icons[tool.slug].tone;

export function ToolIcon({ slug, size = 24 }: { slug: Tool["slug"]; size?: number }) {
  const { Icon } = icons[slug];
  return <Icon size={size} strokeWidth={1.75} aria-hidden />;
}

/** Un botón por herramienta. */
export function ToolList({ tools, titleAs: Title = "h2" }: { tools: Tool[]; titleAs?: "h2" | "h3" }) {
  return (
    <ul className={accessGridClass}>
      {tools.map((t) => (
        <li key={t.slug} className={accessCardClass}>
          <span className={`${accessIconClass} ${toolTone(t)}`}>
            <ToolIcon slug={t.slug} size={20} />
          </span>
          <div className="min-w-0">
            <Title className="text-body font-semibold">
              <Link href={toolPath(t)} className="after:absolute after:inset-0 after:rounded-card">
                {t.name}
              </Link>
            </Title>
            <p className="mt-2 text-body text-muted">{t.short}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
