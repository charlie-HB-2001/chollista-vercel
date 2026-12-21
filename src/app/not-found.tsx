import Link from "next/link";
import { buttonClass } from "@/components/button";
import { EmptyState } from "@/components/states";

export default function NotFound() {
  return (
    <div className="py-10">
      <EmptyState
        titleAs="h1"
        title="Esta página no existe"
        text="Puede que el enlace haya cambiado. Prueba desde Favoritos o Chollos."
        action={
          <div className="flex gap-2">
            <Link href="/favoritos" className={buttonClass()}>Favoritos</Link>
            <Link href="/chollos" className={buttonClass({ variant: "soft" })}>Chollos</Link>
          </div>
        }
      />
    </div>
  );
}
