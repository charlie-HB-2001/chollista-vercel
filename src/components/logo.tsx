import Image from "next/image";
import Link from "next/link";
import logoMark from "../../public/logo-mark.png";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-control ${className}`} aria-label="Chollista, ir al inicio">
      <Image src={logoMark} alt="" width={28} height={28} priority className="h-7 w-7" />
      <span className="text-[1rem] font-bold uppercase tracking-[0.045em] text-ink">Chollista</span>
    </Link>
  );
}
