import Image from "next/image";
import Link from "next/link";
import logoMark from "../../public/logo.svg";

/** Con `compact`, en móvil solo queda el símbolo. */
export function Logo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={`inline-flex h-11 shrink-0 items-center gap-2.5 rounded-control ${className}`} aria-label="Chollista, ir al inicio">
      <Image src={logoMark} alt="" width={30} height={30} priority className="h-7.5 w-7.5 grayscale" />
      <span className={`text-xl font-semibold tracking-[0.01em] text-logo ${compact ? "max-lg:hidden" : ""}`}>Chollista</span>
    </Link>
  );
}
