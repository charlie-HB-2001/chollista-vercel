import { Gift, Scale, ScanSearch, Thermometer, Zap, type LucideIcon } from "lucide-react";
import { toolPath, type Tool } from "@/data/tools";
import { InfoList, InfoRow } from "./info-list";

const icons: Record<Tool["slug"], LucideIcon> = {
  "detector-dropshipping": ScanSearch,
  "consumo-electrico": Zap,
  "potencia-por-metro-cuadrado": Thermometer,
  "amigo-invisible": Gift,
  "precio-por-unidad": Scale,
};

export function ToolIcon({ slug, size = 22 }: { slug: Tool["slug"]; size?: number }) {
  const Icon = icons[slug];
  return <Icon size={size} strokeWidth={1.5} aria-hidden />;
}

/** Una fila por herramienta. */
export function ToolList({ tools, titleAs = "h2" }: { tools: Tool[]; titleAs?: "h2" | "h3" }) {
  return (
    <InfoList>
      {tools.map((t) => (
        <InfoRow key={t.slug} href={toolPath(t)} icon={<ToolIcon slug={t.slug} size={20} />} label={t.name} text={t.short} titleAs={titleAs} />
      ))}
    </InfoList>
  );
}
