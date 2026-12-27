import { associateTag } from "@/lib/amazon";

/**
 * Etiqueta junto a los enlaces a Amazon cuando son de afiliado. La explicación completa está en el pie y en /transparencia,
 * pero Amazon pide una marca cerca de los enlaces: https://afiliados.amazon.es/help/node/topic/GHQNZAU6669EZS98
 */
export function AffiliateNote({ className = "mb-6" }: { className?: string }) {
  if (!associateTag()) return null;
  return (
    <p data-aviso-afiliado className={`text-label text-ink-soft ${className}`}>
      Publicidad
    </p>
  );
}
