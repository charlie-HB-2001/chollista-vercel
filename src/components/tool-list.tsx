import Link from "next/link";
import { ArrowRight, Gift, Scale, ScanSearch, Thermometer, Zap, type LucideIcon } from "lucide-react";
import { toolPath, type Tool } from "@/data/tools";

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
    <ul className="filas-iguales gap-4 md:grid-cols-2 md:gap-4">
      {tools.map((t) => (
        <li key={t.slug} className="group relative flex h-full items-center gap-4 rounded-card border border-line bg-panel relleno-4 min-h-26 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-hover active:bg-subtle">
          <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-field ${toolTone(t)}`}>
            <ToolIcon slug={t.slug} />
          </span>
          <div className="min-w-0 flex-1">
            <Title className="text-body font-semibold">
              <Link href={toolPath(t)} className="after:absolute after:inset-0 after:rounded-card">
                {t.name}
              </Link>
            </Title>
            <p className="mt-1 text-label text-muted">{t.short}</p>
          </div>
          <ArrowRight size={20} strokeWidth={1.75} className="shrink-0 text-accent-strong transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
        </li>
      ))}
    </ul>
  );
}
