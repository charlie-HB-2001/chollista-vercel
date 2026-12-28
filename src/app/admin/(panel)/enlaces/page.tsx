import type { Metadata } from "next";
import { archiveLink, registerLink } from "@/app/admin/_acciones/propietario";
import { ActionButton } from "@/components/admin/form";
import { AdminHeader, Badge, Empty, Filters, Notice, Pager, RowItem, Rows } from "@/components/admin/ui";
import { associateTag, publicProductUrl } from "@/lib/amazon";
import { allRows } from "@/lib/all-rows";
import { requirePanel } from "@/lib/admin/access";
import { linkStatus } from "@/lib/admin/labels";
import { matches, paginate, readParams, rows, withParams } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Enlaces de afiliado" };
export const instant = false;

export default async function LinksPage({ searchParams }: PageProps<"/admin/enlaces">) {
  const { db, role } = await requirePanel();
  const { q, enlace, pagina } = await readParams(searchParams, "q", "enlace", "pagina");
  const products = rows(await allRows((from, to) => db.from("products").select("id, name, asin, store, affiliate_url, link_status, affiliate_links(id, url, associates_tag, status)").order("name").order("id").range(from, to)));
  const found = products.filter((p) => (!enlace || p.link_status === enlace) && matches(q, p.name, p.asin));
  const { items, page, pages } = paginate(found, pagina);
  const tag = associateTag();
  return (
    <>
      <AdminHeader title="Enlaces de afiliado" description={<>La web los construye con el ASIN y la etiqueta <strong>{tag ?? "(ninguna)"}</strong>; los de otras tiendas los hace el bot al publicarlos. No se pueden escribir a mano.</>} />
      <Notice>El registro guarda qué dirección se ha usado para cada producto. Los enlaces se muestran como texto: abrirlos contaría como una visita de afiliado.</Notice>
      <Filters action="/admin/enlaces" query={q} placeholder="Nombre o ASIN" selects={[{ name: "enlace", label: "Enlace", value: enlace, options: Object.entries(linkStatus).map(([value, { label }]) => ({ value, label })) }]} />
      {items.length === 0 ? <Empty>Ningún producto coincide con la búsqueda.</Empty> : (
        <Rows label="Enlaces">
          {items.map((p) => {
            const url = publicProductUrl({ asin: p.asin, linkStatus: p.link_status, ...(p.store && p.affiliate_url && { offer: { store: p.store, url: p.affiliate_url } }) });
            const active = p.affiliate_links.filter((l) => l.status === "active");
            const current = active.some((l) => l.url === url);
            return (
              <RowItem
                key={p.id}
                href={`/admin/productos/${p.id}`}
                title={p.name}
                detail={
                  <>
                    <span className="block break-all">{url ?? "Sin botón hasta que se compruebe el enlace"}</span>
                    {active.filter((l) => l.url !== url).map((l) => <span key={l.id} className="block break-all text-warning">Registrado con otra dirección: {l.url}</span>)}
                  </>
                }
                badges={<><Badge {...linkStatus[p.link_status]} />{current && <Badge label="Registrado" tone="positive" />}</>}
                actions={role === "owner" && (
                  <>
                    {active.map((l) => <ActionButton key={l.id} action={archiveLink} fields={{ id: l.id }} describe={p.name}>Archivar registro</ActionButton>)}
                    {url && !p.store && active.length === 0 && <ActionButton action={registerLink} fields={{ product_id: p.id }} describe={p.name}>Registrar</ActionButton>}
                  </>
                )}
              />
            );
          })}
        </Rows>
      )}
      <Pager page={page} pages={pages} href={(n) => withParams("/admin/enlaces", { q, enlace, pagina: n })} />
    </>
  );
}
