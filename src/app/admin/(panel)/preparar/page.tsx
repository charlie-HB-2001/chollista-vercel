import type { Metadata } from "next";
import { LinkPreparer } from "@/components/admin/link-preparer";
import { AdminHeader } from "@/components/admin/ui";
import { associateTag } from "@/lib/amazon";
import { requirePanel } from "@/lib/admin/access";
import { categoryOptions } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Preparar enlaces" };
export const instant = false;

export default async function PrepareLinksPage({ searchParams }: PageProps<"/admin/preparar">) {
  const { db } = await requirePanel();
  const { enlace } = await searchParams;
  const tag = associateTag();
  return (
    <div className="max-w-3xl">
      <AdminHeader title="Preparar enlaces" description={<>Pega de una vez los productos que hayas elegido en Amazon. Cada enlace sale limpio, sin repetir y con la etiqueta <strong>{tag ?? "(ninguna)"}</strong>.</>} />
      <LinkPreparer categories={await categoryOptions(db)} initial={typeof enlace === "string" ? enlace.slice(0, 2000) : undefined} />
    </div>
  );
}
