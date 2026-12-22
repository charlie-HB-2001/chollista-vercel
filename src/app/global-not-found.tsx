import type { Metadata } from "next";
import { PublicShell } from "@/components/public-shell";
import { NotFoundState } from "@/components/states";
import RootLayout from "./layout";

export const metadata: Metadata = { title: "Página no encontrada · Chollista", robots: { index: false } };

/**
 * Direcciones que no existen, con el marco de la web pública. Es `global-not-found` y no `not-found`
 * porque Next.js incluye el `not-found` raíz, con todo el buscador, en cada página de la web y del panel.
 */
export default function GlobalNotFound() {
  return (
    <RootLayout>
      <PublicShell>
        <NotFoundState />
      </PublicShell>
    </RootLayout>
  );
}
