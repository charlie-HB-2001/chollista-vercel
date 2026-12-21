import Link from "next/link";
import { associateTag } from "@/lib/amazon";

/** Aviso visible junto a los listados cuando los enlaces son de afiliado. */
export function AffiliateNote({ className = "mb-6" }: { className?: string }) {
  if (!associateTag()) return null;
  return (
    <p className={`text-[0.85rem] leading-relaxed text-ink-soft ${className}`}>
      Publicidad: los enlaces a Amazon son de afiliado y podemos recibir una comisión si compras.{" "}
      <Link href="/transparencia" className="font-medium text-accent underline">Más información</Link>
    </p>
  );
}
