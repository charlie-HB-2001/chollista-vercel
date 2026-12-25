import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TaskList } from "@/components/admin/attention";
import { NewProducts } from "@/components/admin/new-products";
import { AdminHeader, Badge, Empty, Notice, RowItem, Rows } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { allRows } from "@/lib/all-rows";
import { attention } from "@/lib/admin/attention";
import { requirePanel } from "@/lib/admin/access";
import { missing } from "@/lib/admin/completeness";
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
  const now = new Date().getTime();
  const [posts, products, favorites, deals, sources, logs, errors] = await Promise.all([
    allRows((from, to) => db.from("source_posts").select("id").in("status", OPEN_POSTS).order("id").range(from, to)),
    allRows((from, to) => db.from("products").select("status, link_status, brand, description, category_id, keywords").order("id").range(from, to)),
    allRows((from, to) => db.from("favorites").select("status, origin").order("id").range(from, to)),
    allRows((from, to) => db.from("deals").select("id, headline, status, valid_until").order("id").range(from, to)),
    db.from("sources").select("id, channel_name, status, authorized_at, last_event_at"),
    db.from("automation_logs").select("id, workflow, status, message, created_at").in("status", ["error", "warning"]).order("id", { ascending: false }).limit(5),
    db.from("automation_logs").select("id", { count: "exact", head: true }).eq("status", "error").gte("created_at", new Date(now - DAY).toISOString()),
  ]);
  const queue = rows(posts).length;
  const catalog = rows(products);
  const lacks = catalog.map(missing);
  const favs = rows(favorites);
  const fromTelegram = favs.filter((f) => f.status === "published" && f.origin !== "editorial").length;
  const allDeals = rows(deals);
  const published = allDeals.filter((d) => d.status === "published");
  const withEnding = (state: EndingFilter) => published.filter((d) => endingFilter(d.valid_until, now) === state).length;
  const channels = rows(sources);
  const problems = rows(logs);
  const { today, later } = attention({
    queue,
    dealsToReview: allDeals.filter((d) => d.status === "pending_review").length,
    dealsOverdue: withEnding("pasada"),
    dealsEnding: withEnding("pronto"),
    dealsOpenEnded: withEnding("sin-fecha"),
    recentErrors: errors.count ?? 0,
    unlinked: lacks.filter((m) => m.includes("enlace")).length,
    incomplete: lacks.filter((m) => m.some((g) => g !== "enlace")).length,
    channelsWaiting: channels.filter((s) => s.status === "pending").length,
    silentChannels: channels.filter((s) => s.status === "active" && now - Date.parse(s.last_event_at ?? s.authorized_at ?? "") > 3 * DAY).map((s) => s.channel_name),
  });

  return (
    <>
      <AdminHeader title="Resumen" description={<>Lo que guardas en el panel <strong>se ve en la web al momento</strong>. ¿Dudas? <Link href="/admin/ayuda" className="font-medium text-accent-strong underline">Cómo se usa el panel</Link>.</>} />
      {aviso === "propietario" && <Notice tone="warning">Esa página es solo para el propietario.</Notice>}
      {role === "owner" && (
        <Suspense>
          <BotAlert />
        </Suspense>
      )}
      <div className="mb-8 grid items-start gap-8 xl:grid-cols-2">
        <TaskList title="Para hoy" tasks={today} empty="Nada urgente." urgent />
        <TaskList title="Cuando puedas" tasks={later} empty="Nada más pendiente." />
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat href="/admin/revision" value={queue} label="Por revisar" detail={queue ? "Mensajes recibidos" : "Cola vacía"} alert={queue > 0} />
        <Stat href="/admin/productos" value={catalog.length} label="Productos" detail="En el catálogo" />
        <Stat
          href={fromTelegram ? "/admin/favoritos?origen=telegram&orden=recientes" : "/admin/favoritos"}
          value={favs.filter((f) => f.status === "published").length}
          label="Favoritos activos"
          detail={fromTelegram ? `${fromTelegram} de Telegram, ver los últimos` : `${favs.length} en total`}
        />
        <Stat href="/admin/chollos" value={published.length} label="Chollos publicados" detail={`${allDeals.length} en total`} />
      </div>
      <NewProducts db={db} period={isPeriod(dias) ? dias : "hoy"} now={now} />
      <section className="mt-8 max-w-4xl">
        <h2 className="mb-3 text-heading font-semibold">Últimos errores y avisos</h2>
        {problems.length === 0 ? <Empty>Las automatizaciones no han registrado errores.</Empty> : (
          <Rows label="Errores y avisos">
            {problems.map((l) => <RowItem key={l.id} title={l.message || l.workflow} detail={`${l.workflow} · ${formatDateTime(l.created_at)}`} badges={<Badge {...logStatus[l.status as "error"]} />} />)}
          </Rows>
        )}
      </section>
    </>
  );
}
