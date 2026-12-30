import Image from "next/image";
import Link from "next/link";
import logoMark from "../../public/logo.svg";

/** Con `compact`, en móvil solo queda el símbolo. */
export function Logo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-control ${className}`} aria-label="Chollista, ir al inicio">
      <Image src={logoMark} alt="" width={30} height={30} priority className="h-8 w-8" />
      <span className={`text-body md:text-heading font-semibold text-logo ${compact ? "max-lg:hidden" : "md:max-lg:hidden"}`}>Chollista</span>
    </Link>
  );
}
