import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewProducts } from "@/components/admin/new-products";
import { AdminHeader, Badge, Empty, Notice, RowItem, Rows } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { allRows } from "@/lib/all-rows";
import { requirePanel } from "@/lib/admin/access";
import { endingFilter, type EndingFilter } from "@/lib/admin/ending";
import { logStatus, OPEN_POSTS } from "@/lib/admin/labels";
import { isPeriod } from "@/lib/admin/period";
import { readParams, rows } from "@/lib/admin/queries";
import { databaseProblem } from "@/lib/telegram/bot";
import { telegramConfig } from "@/lib/telegram/config";

export const metadata: Metadata = { title: "Resumen" };
export const instant = false;

const DAY = 24 * 60 * 60 * 1000;

function Stat({ href, value, label, detail, alert = false }: { href: string; value: number; label: string; detail: string; alert?: boolean }) {
  return (
    <Link href={href} className="rounded-card border border-line bg-panel p-4 transition-shadow hover:shadow-hover">
      <p className="text-label text-ink-soft">{label}</p>
      <p className="tabular mt-1 text-title font-semibold">{value}</p>
      <p className={`text-caption ${alert ? "text-warning" : "text-muted"}`}>{detail}</p>
    </Link>
  );
}

/** Telegram solo guarda 24 horas lo que no puede entregar: un fallo aquí hace perder mensajes. */
async function BotAlert() {
  const { botToken, databaseUrl } = telegramConfig();
  const problem = botToken && databaseUrl ? await databaseProblem() : null;
  if (!problem) return null;
  return (
    <Notice tone="danger">
      Los mensajes de Telegram no se están guardando. {problem}. <Link href="/admin/fuentes" className="font-medium underline">Ver el bot</Link>
    </Notice>
  );
}

export default async function SummaryPage({ searchParams }: PageProps<"/admin">) {
  const { db, role } = await requirePanel();
  const { aviso, dias } = await readParams(searchParams, "aviso", "dias");
  const [posts, products, favorites, deals, sources, logs] = await Promise.all([
    allRows((from, to) => db.from("source_posts").select("id").in("status", OPEN_POSTS).order("id").range(from, to)),
    allRows((from, to) => db.from("products").select("status, link_status").order("id").range(from, to)),
    allRows((from, to) => db.from("favorites").select("status, origin").order("id").range(from, to)),
    allRows((from, to) => db.from("deals").select("id, headline, status, valid_until").order("id").range(from, to)),
    db.from("sources").select("id, channel_name, status, authorized_at, last_event_at"),
    db.from("automation_logs").select("id, workflow, status, message, created_at").in("status", ["error", "warning"]).order("id", { ascending: false }).limit(5),
  ]);
  const queue = rows(posts).length;
  const catalog = rows(products);
  const unlinked = catalog.filter((p) => p.link_status === "pending_review" && p.status !== "archived" && p.status !== "rejected").length;
  const favs = rows(favorites);
  const fromTelegram = favs.filter((f) => f.status === "published" && f.origin !== "editorial").length;
  const allDeals = rows(deals);
  const published = allDeals.filter((d) => d.status === "published");
  const now = new Date().getTime();
  const withEnding = (state: EndingFilter) => published.filter((d) => endingFilter(d.valid_until, now) === state).length;
  const [overdue, ending, openEnded] = [withEnding("pasada"), withEnding("pronto"), withEnding("sin-fecha")];
  const toReview = allDeals.filter((d) => d.status === "pending_review").length;
  const channels = rows(sources);
  const unauthorized = channels.filter((s) => s.status === "pending").length;
  const silent = channels.filter((s) => s.status === "active" && now - Date.parse(s.last_event_at ?? s.authorized_at ?? "") > 3 * DAY);
  const problems = rows(logs);
  const tasks = [
    queue > 0 && { href: "/admin/revision", text: `${queue} ${queue === 1 ? "mensaje espera" : "mensajes esperan"} revisión` },
    toReview > 0 && { href: "/admin/chollos?estado=pending_review", text: `${toReview} ${toReview === 1 ? "chollo está" : "chollos están"} por revisar` },
    overdue > 0 && { href: "/admin/chollos?fin=pasada", text: `${overdue} ${overdue === 1 ? "chollo publicado ha" : "chollos publicados han"} pasado su fecha de fin` },
    ending > 0 && { href: "/admin/chollos?fin=pronto", text: `${ending} ${ending === 1 ? "chollo publicado termina" : "chollos publicados terminan"} en las próximas 24 horas` },
    openEnded > 0 && { href: "/admin/chollos?fin=sin-fecha", text: `${openEnded} ${openEnded === 1 ? "chollo publicado no tiene" : "chollos publicados no tienen"} fecha de fin` },
    unlinked > 0 && { href: "/admin/productos?enlace=pending_review", text: `${unlinked} ${unlinked === 1 ? "producto tiene" : "productos tienen"} el enlace sin verificar` },
    unauthorized > 0 && { href: "/admin/fuentes", text: `${unauthorized} ${unauthorized === 1 ? "canal espera" : "canales esperan"} autorización` },
    ...silent.map((s) => ({ href: "/admin/fuentes", text: `El canal «${s.channel_name}» lleva más de 3 días sin mensajes` })),
  ].filter((t) => t !== false);

  return (
    <>
      <AdminHeader title="Resumen" />
      {aviso === "propietario" && <Notice tone="warning">Esa página es solo para el propietario.</Notice>}
      {role === "owner" && (
        <Suspense>
          <BotAlert />
        </Suspense>
      )}
      <Notice>
        Lo que guardas aquí <strong>se ve en la web pública al momento</strong>. Solo se enseña lo activo y publicado; los borradores, las notas y los precios anotados se quedan en el panel.
      </Notice>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat href="/admin/revision" value={queue} label="Por revisar" detail={queue ? "Mensajes recibidos" : "Cola vacía"} alert={queue > 0} />
        <Stat href="/admin/productos" value={catalog.length} label="Productos" detail={`${unlinked} con el enlace sin verificar`} alert={unlinked > 0} />
        <Stat
          href={fromTelegram ? "/admin/favoritos?origen=telegram&orden=recientes" : "/admin/favoritos"}
          value={favs.filter((f) => f.status === "published").length}
          label="Favoritos activos"
          detail={fromTelegram ? `${fromTelegram} de Telegram, ver los últimos` : `${favs.length} en total`}
        />
        <Stat href="/admin/chollos" value={published.length} label="Chollos publicados" detail={`${allDeals.length} en total`} />
      </div>
      <NewProducts db={db} period={isPeriod(dias) ? dias : "hoy"} now={now} />
      <div className="mt-8 grid items-start gap-8 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 text-heading font-semibold">Pendiente</h2>
          {tasks.length === 0 ? <Empty>No hay nada pendiente.</Empty> : (
            <Rows label="Pendiente">{tasks.map((t) => <RowItem key={t.text} href={t.href} title={t.text} />)}</Rows>
          )}
        </section>
        <section>
          <h2 className="mb-3 text-heading font-semibold">Últimos errores y avisos</h2>
          {problems.length === 0 ? <Empty>Las automatizaciones no han registrado errores.</Empty> : (
            <Rows label="Errores y avisos">
              {problems.map((l) => <RowItem key={l.id} title={l.message || l.workflow} detail={`${l.workflow} · ${formatDateTime(l.created_at)}`} badges={<Badge {...logStatus[l.status as "error"]} />} />)}
            </Rows>
          )}
        </section>
      </div>
    </>
  );
}
