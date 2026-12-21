import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="py-10">
      <EmptyState
        title="Esta página no existe"
        text="Puede que el enlace haya cambiado. Prueba desde Favoritos o Chollos."
        action={
          <div className="flex gap-2">
            <Link href="/favoritos" className="inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-strong">Favoritos</Link>
            <Link href="/chollos" className="inline-flex h-10 items-center rounded-full bg-accent-soft px-5 text-sm font-medium text-accent-strong hover:bg-[#d4e3f8]">Chollos</Link>
          </div>
        }
      />
    </div>
  );
}
