import type { Metadata } from "next";
import Link from "next/link";
import { CopyText } from "@/components/admin/copy-text";
import { AdminHeader, Empty, Notice, Section } from "@/components/admin/ui";
import { buttonClass } from "@/components/button";
import { requirePanel } from "@/lib/admin/access";
import { groupMessage, MAX_MESSAGE_ITEMS, TELEGRAM_LIMIT, type MessageItem } from "@/lib/admin/group-message";
import { isPeriod, periodRange, periods, type Period } from "@/lib/admin/period";
import { readParams, rows } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Mensaje con varios productos" };
export const instant = false;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
/** Lo marcado en un listado. Se lee aparte porque ocupa más que un filtro. */
const readIds = (value: string | string[] | undefined) => (typeof value === "string" ? [...new Set(value.split(","))].filter((id) => UUID.test(id)).slice(0, 50) : []);
const titles: Record<Period, string> = { hoy: "Lo nuevo de hoy en Chollista", ayer: "Lo nuevo de ayer en Chollista", semana: "Lo nuevo de esta semana en Chollista" };

export default async function MessagePage({ searchParams }: PageProps<"/admin/mensaje">) {
  const { db } = await requirePanel();
  const all = await searchParams;
  const [favorites, deals] = [readIds(all.favoritos), readIds(all.chollos)];
  const { alta } = await readParams(searchParams, "alta");
  const now = new Date().getTime();

  let title = "Selección de Chollista";
  let wanted = 0;
  let items: MessageItem[] = [];
  if (deals.length > 0) {
    title = "Chollos en Chollista";
    wanted = deals.length;
    const found = rows(await db.from("deals").select("id, headline, status, valid_until, products(slug, status)").in("id", deals));
    items = deals.flatMap((id) => {
      const d = found.find((x) => x.id === id);
      const visible = d && d.status === "published" && d.products.status === "active" && (!d.valid_until || Date.parse(d.valid_until) > now);
      return visible ? [{ name: d.headline, slug: d.products.slug, validUntil: d.valid_until }] : [];
    });
  } else if (favorites.length > 0) {
    wanted = favorites.length;
    const found = rows(await db.from("favorites").select("id, status, products(name, slug, status)").in("id", favorites));
    items = favorites.flatMap((id) => {
      const x = found.find((f) => f.id === id);
      return x && x.status === "published" && x.products.status === "active" ? [{ name: x.products.name, slug: x.products.slug }] : [];
    });
  } else if (isPeriod(alta)) {
    title = titles[alta];
    const { from, to } = periodRange(alta, now);
    const found = rows(await db.from("favorites").select("products!inner(name, slug, status, created_at)").eq("status", "published").eq("products.status", "active").gte("products.created_at", from).lt("products.created_at", to));
    wanted = found.length;
    items = found.map((x) => x.products).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(({ name, slug }) => ({ name, slug }));
  }
  const hidden = wanted - items.length;
  const shown = items.slice(0, MAX_MESSAGE_ITEMS);
  const text = groupMessage(title, shown);

  return (
    <div className="max-w-3xl">
      <AdminHeader title="Mensaje con varios productos" description="Un texto listo para pegar en un grupo o en un canal. Cada producto lleva a su ficha en Chollista. No se envía nada: lo mandas tú." />
      <nav aria-label="Con los productos nuevos" className="mb-5 flex flex-wrap items-center gap-2 text-label">
        <span className="text-ink-soft">Con lo nuevo de:</span>
        {periods.map((p) => {
          const current = favorites.length + deals.length === 0 && p.value === alta;
          return (
            <Link key={p.value} href={`/admin/mensaje?alta=${p.value}`} aria-current={current ? "page" : undefined} className={buttonClass({ variant: current ? "soft" : "outline", size: "sm" })}>
              {p.label}
            </Link>
          );
        })}
      </nav>
      {hidden > 0 && <Notice tone="warning">{hidden === 1 ? "Uno de los marcados no se ve" : `${hidden} de los marcados no se ven`} en la web ahora mismo, así que no se {hidden === 1 ? "ha incluido" : "han incluido"}.</Notice>}
      {items.length > shown.length && <Notice>Se incluyen {shown.length} de {items.length}, para que quepan en un mensaje.</Notice>}
      {shown.length > 0 ? (
        <Section title={shown.length === 1 ? "1 producto" : `${shown.length} productos`} description="Puedes retocarlo aquí: los retoques no se guardan.">
          <CopyText key={text} label="Mensaje" text={text} rows={16} share limit={TELEGRAM_LIMIT} />
        </Section>
      ) : (
        wanted === 0 && (
          <Empty>
            {isPeriod(alta) ? "En esos días no ha entrado ningún producto que se vea en Favoritos. " : "Elige unos días aquí arriba, o marca lo que quieras en "}
            {!isPeriod(alta) && (
              <>
                <Link href="/admin/favoritos" className="font-medium underline">Favoritos</Link> o en <Link href="/admin/chollos" className="font-medium underline">Chollos</Link> y pulsa «Preparar mensaje».
              </>
            )}
          </Empty>
        )
      )}
    </div>
  );
}
