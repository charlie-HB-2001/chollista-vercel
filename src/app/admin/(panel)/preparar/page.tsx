import type { Metadata } from "next";
import { LinkPreparer } from "@/components/admin/link-preparer";
import { AdminHeader } from "@/components/admin/ui";
import { associateTag } from "@/lib/amazon";
import { requirePanel } from "@/lib/admin/access";
import { categoryOptions } from "@/lib/admin/queries";
import { amazonLinksInText } from "@/lib/telegram/paste";

export const metadata: Metadata = { title: "Preparar enlaces" };
export const instant = false;

/**
 * Lo que llega de «Compartir» en el móvil (public/panel.webmanifest) o del buscador del panel.
 * Android manda el enlace dentro del texto, y a veces del título: se usa el primero que lo lleve.
 */
async function sharedText(searchParams: PageProps<"/admin/preparar">["searchParams"]) {
  const params = await searchParams;
  const parts = ["texto", "enlace", "titulo"].map((name) => params[name]).flatMap((v) => (typeof v === "string" && v.trim() ? [v.trim().slice(0, 2000)] : []));
  // «Mira este producto: Paraguas azul https://…»: sin la presentación se reconoce el nombre.
  const withLink = parts.find((text) => amazonLinksInText(text).length > 0)?.replace(/^(?:mira|echa|he encontrado|te recomiendo)[^:\n]{0,60}:\s+/i, "");
  return { shared: withLink ?? parts[0], ready: withLink !== undefined };
}

export default async function PrepareLinksPage({ searchParams }: PageProps<"/admin/preparar">) {
  const { db } = await requirePanel();
  const { shared, ready } = await sharedText(searchParams);
  const tag = associateTag();
  return (
    <div className="max-w-3xl">
      <AdminHeader title="Preparar enlaces" description={<>Pega de una vez los productos que hayas elegido en Amazon. Cada enlace sale limpio, sin repetir y con la etiqueta <strong>{tag ?? "(ninguna)"}</strong>.</>} />
      <LinkPreparer categories={await categoryOptions(db)} initial={shared} prepareNow={ready} />
    </div>
  );
}
