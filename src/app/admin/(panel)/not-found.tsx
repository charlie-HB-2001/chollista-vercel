import Link from "next/link";
import { buttonClass } from "@/components/button";
import { EmptyState } from "@/components/states";

export default function PanelNotFound() {
  return <EmptyState titleAs="h1" title="Este registro no existe" text="Puede que se haya borrado." action={<Link href="/admin" className={buttonClass()}>Ir al resumen</Link>} />;
}
