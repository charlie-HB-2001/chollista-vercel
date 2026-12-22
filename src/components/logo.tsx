import Image from "next/image";
import Link from "next/link";
import logoMark from "../../public/logo-mark.png";

/** Con `compact`, en móvil solo queda el símbolo. */
export function Logo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-control ${className}`} aria-label="Chollista, ir al inicio">
      <Image src={logoMark} alt="" width={30} height={30} priority className="h-7.5 w-7.5" />
      <span className={`text-[1.0625rem] font-bold uppercase tracking-[0.04em] text-ink ${compact ? "max-lg:hidden" : ""}`}>Chollista</span>
    </Link>
  );
}
