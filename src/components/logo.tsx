import Image from "next/image";
import Link from "next/link";
import logoMark from "../../public/logo-mark.png";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 rounded-lg ${className}`} aria-label="Chollista, ir al inicio">
      <Image src={logoMark} alt="" width={30} height={30} priority className="h-[30px] w-[30px]" />
      <span className="text-[1.18rem] font-semibold tracking-[-0.03em] text-ink">
        Chollista
      </span>
    </Link>
  );
}
