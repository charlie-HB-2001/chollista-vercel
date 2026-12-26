import type { Metadata } from "next";
import { createCreator, createSource, setBotAlerts, setBotConnection, setGroupDigest, updateCreator, updateSource } from "@/app/admin/_acciones/propietario";
import { ActionButton, ActionForm, CheckField, SelectField, SubmitButton, TextField } from "@/components/admin/form";
import { AdminHeader, Badge, Details, Empty, Notice, RowItem, Rows, Section } from "@/components/admin/ui";
import type { Row } from "@/lib/admin/database.types";
import { formatDate, formatDateTime } from "@/lib/format";
import { requirePanel } from "@/lib/admin/access";
import { sourceStatus } from "@/lib/admin/labels";
import { rows } from "@/lib/admin/queries";
import { botStatus, type BotStatus } from "@/lib/telegram/bot";

export const metadata: Metadata = { title: "Creadores y canales" };
export const instant = false;

function CreatorFields({ creator }: { creator?: Row<"creators"> }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label="Nombre" defaultValue={creator?.name} />
        <TextField name="contact_email" type="email" label="Correo de contacto" defaultValue={creator?.contact_email ?? ""} hint="Solo lo ve el propietario." />
      </div>
      <TextField name="agreement_reference" label="Permiso escrito" defaultValue={creator?.agreement_reference ?? ""} hint="Dónde está guardado y su fecha. Sin él no se puede autorizar un canal." />
      <div>
        <CheckField name="can_republish_text" label="Permite publicar sus textos" defaultChecked={creator?.can_republish_text} />
        <CheckField name="can_republish_images" label="Permite publicar sus imágenes" defaultChecked={creator?.can_republish_images} />
      </div>
    </>
  );
}

function AlertsSection({ ready, alerts }: { /** false: falta la migración 0009. */ ready: boolean; /** null: no se han activado nunca. */ alerts: Row<"bot_alerts"> | null }) {
  return (
    <Section title="Avisos de averías" description="Un mensaje privado del bot a quienes administran tus grupos, si hay mensajes sin procesar, enlaces que no reconoce o falla la conexión. Agrupados, sin repetir lo mismo en 24 horas." className="mb-8">
      {!ready ? (
        <p className="text-label text-ink-soft">Todavía no se pueden activar: falta aplicar la migración 0009 en Supabase.</p>
      ) : (
        <>
          <Details
            items={[
              ["Estado", <Badge key="estado" {...(alerts?.enabled ? { label: "Activados", tone: "positive" as const } : { label: "Desactivados", tone: "neutral" as const })} />],
              ["Último aviso", alerts?.last_sent_at && formatDateTime(alerts.last_sent_at)],
            ]}
          />
          <p className="mt-4 text-label text-ink-soft">Telegram solo deja escribir a quien ha abierto antes el chat del bot y ha pulsado «Iniciar».</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {alerts?.enabled ? (
              <ActionButton key="off" action={setBotAlerts} fields={{ intent: "off" }}>Desactivar avisos</ActionButton>
            ) : (
              <ActionButton key="on" action={setBotAlerts} fields={{ intent: "on" }} variant="primary">Activar avisos</ActionButton>
            )}
            <ActionButton action={setBotAlerts} fields={{ intent: "test" }}>Enviar uno de prueba</ActionButton>
          </div>
        </>
      )}
    </Section>
  );
}

function DigestSection({ ready, groups, digests }: { /** false: falta la migración 0012. */ ready: boolean; groups: Row<"sources">[]; digests: Row<"group_digests">[] }) {
  return (
    <Section title="Resumen diario en el grupo" description="Un mensaje del bot por la mañana, sin sonido, con lo nuevo de la web y sin precios. Si hay menos de tres productos nuevos, espera a juntarlos." className="mb-8">
      {!ready ? (
        <p className="text-label text-ink-soft">Todavía no se puede activar: falta aplicar la migración 0012 en Supabase.</p>
      ) : (
        <ul className="space-y-5">
          {groups.map((g) => {
            const digest = digests.find((d) => d.source_id === g.id);
            return (
              <li key={g.id} aria-label={`Resumen de ${g.channel_name}`}>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-medium">{g.channel_name}</span>
                  <Badge {...(digest?.enabled ? { label: "Resumen activado", tone: "positive" as const } : { label: "Resumen desactivado", tone: "neutral" as const })} />
                  {digest?.last_sent_at && <span className="text-caption text-muted">Último: {formatDateTime(digest.last_sent_at)}</span>}
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {digest?.enabled ? (
                    <ActionButton key="off" action={setGroupDigest} fields={{ id: g.id, intent: "off" }}>Desactivar resumen</ActionButton>
                  ) : (
                    <ActionButton key="on" action={setGroupDigest} fields={{ id: g.id, intent: "on" }} variant="primary">Activar resumen</ActionButton>
                  )}
                  <ActionButton action={setGroupDigest} fields={{ id: g.id, intent: "test" }}>Enviar un ejemplo por privado</ActionButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function BotSection({ bot }: { bot: BotStatus }) {
  const label = bot.connected && bot.database ? { label: "Conectado, pero no guarda mensajes", tone: "danger" as const } : bot.connected ? { label: "Conectado", tone: "positive" as const } : { label: bot.missing.length ? "Sin configurar" : "Sin conectar", tone: "warning" as const };
  return (
    <Section title="Bot de Telegram" description="Recibe los mensajes nuevos y editados de los canales y grupos autorizados, y publica en Favoritos los productos que pasan los filtros." className="mb-8">
      <Details
        items={[
          ["Estado", <Badge key="estado" {...label} />],
          ["Bot", bot.username && `@${bot.username}`],
          ["Base de datos", bot.missing.includes("AUTOMATION_DATABASE_URL") ? null : bot.database ? <span key="datos" className="text-danger">{bot.database}</span> : "Lista para guardar mensajes"],
          ["Mensajes por llegar", bot.connected ? String(bot.pending) : null],
          ["Último problema", bot.problem],
        ]}
      />
      {bot.missing.length > 0 ? (
        <p className="mt-4 text-label text-ink-soft">
          Falta configurar en Vercel: {bot.missing.join(", ")}. No escribas aquí sus valores.
        </p>
      ) : (
        <div className="mt-4">
          {bot.outdated && (
            <div className="mb-3">
              <p className="mb-2 text-label text-ink-soft">El bot sabe hacer más cosas que cuando se conectó. Actualiza la conexión para activarlas.</p>
              <ActionButton action={setBotConnection} fields={{ intent: "connect" }} variant="primary">Actualizar la conexión</ActionButton>
            </div>
          )}
          {bot.connected ? (
            <ActionButton action={setBotConnection} fields={{ intent: "disconnect" }} confirm="¿Dejar de recibir mensajes?">Desconectar</ActionButton>
          ) : (
            <ActionButton action={setBotConnection} fields={{ intent: "connect" }} variant="primary">Conectar el bot</ActionButton>
          )}
        </div>
      )}
    </Section>
  );
}

const summary = (s: Row<"sources">) => [s.authorized_at ? `Autorizado el ${formatDate(s.authorized_at)}` : "Nunca autorizado", s.last_event_at ? `Último mensaje: ${formatDateTime(s.last_event_at)}` : "Sin mensajes"].join(" · ");

/** Telegram cambia el número de un grupo al hacer administrador al bot: el anterior queda revocado y ya no sirve. */
const isOldNumber = (s: Row<"sources">, all: Row<"sources">[]) => s.kind === "group" && s.status === "revoked" && all.some((o) => o.kind === "group" && o.status !== "revoked" && o.channel_name === s.channel_name);

export default async function SourcesPage() {
  const { db, role } = await requirePanel();
  const owner = role === "owner";
  const [sourceRows, creatorRows, bot, alerts, digests] = await Promise.all([db.from("sources").select("*").order("channel_name"), owner ? db.from("creators").select("*").order("name") : null, owner ? botStatus() : null, owner ? db.from("bot_alerts").select("*").maybeSingle() : null, owner ? db.from("group_digests").select("*") : null]);
  const sources = rows(sourceRows);
  const activeGroups = sources.filter((s) => s.kind === "group" && s.status === "active");
  const creators = creatorRows ? rows(creatorRows) : [];

  return (
    <div className="max-w-4xl">
      <AdminHeader title="Creadores y canales" description="De quién se aceptan mensajes. Un canal solo se puede autorizar con el permiso escrito de su creador. Un grupo tuyo no lo necesita." />
      {!owner && <Notice>Puedes consultar los canales. Autorizarlos, y ver los datos de los creadores, es cosa del propietario.</Notice>}
      {bot && <BotSection bot={bot} />}
      {alerts && bot?.missing.length === 0 && <AlertsSection ready={!alerts.error} alerts={alerts.data} />}
      {digests && bot?.missing.length === 0 && activeGroups.length > 0 && <DigestSection ready={!digests.error} groups={activeGroups} digests={digests.data ?? []} />}
      <h2 className="mb-3 text-heading font-semibold">Canales y grupos</h2>
      {sources.length === 0 && <Empty>No hay ningún canal ni grupo registrado. Aparecen solos al añadir el bot, siempre sin autorizar.</Empty>}
      {!owner && sources.length > 0 && <Rows label="Canales">{sources.map((s) => <RowItem key={s.id} title={s.channel_name} detail={summary(s)} badges={<Badge {...sourceStatus[s.status]} />} />)}</Rows>}
      {owner && (
        <ul className="space-y-3">
          {sources.map((s) => (
            <li key={s.id}>
              <details className="rounded-card border border-line bg-panel">
                <summary className="flex min-h-14 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
                  <span className="font-medium">{s.channel_name}</span>
                  <span className="text-caption text-muted">{summary(s)}</span>
                  <span className="ml-auto"><Badge {...(isOldNumber(s, sources) ? { label: "Número antiguo", tone: "neutral" as const } : sourceStatus[s.status])} /></span>
                </summary>
                <div className="border-t border-line p-4">
                  <ActionForm action={updateSource} hidden={{ id: s.id }} label={`Editar ${s.channel_name}`}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {s.kind === "channel" && <SelectField name="creator_id" label="Creador" placeholder="Sin asignar" options={creators.map((c) => ({ value: c.id, label: c.name }))} defaultValue={s.creator_id ?? ""} />}
                      <SelectField name="status" label="Estado" options={Object.entries(sourceStatus).map(([value, { label }]) => ({ value, label }))} defaultValue={s.status} />
                    </div>
                    {s.kind === "channel" && (
                      <div>
                        <CheckField name="auto_publish" label="Publicar solo, sin revisión" defaultChecked={s.auto_publish} />
                        <CheckField name="replies" label="Contestar en el canal con la ficha (el bot necesita permiso para publicar mensajes)" defaultChecked={s.replies} />
                      </div>
                    )}
                    <p className="text-caption text-muted">
                      {s.kind === "group"
                        ? `Grupo ${s.external_chat_id}. Los productos que se piden se publican sin revisión, si pasan los filtros. Para retirar uno, archívalo en Productos: el grupo no podrá volver a publicarlo.`
                        : `Canal ${s.external_chat_id}. A Chollos solo pasa lo que Amazon tenga rebajado en ese momento.`}
                    </p>
                    <SubmitButton>Guardar</SubmitButton>
                  </ActionForm>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      {owner && (
        <>
          <Section title="Registrar un canal" description="Queda sin autorizar y no se acepta ningún mensaje suyo." className="mt-4">
            <ActionForm action={createSource}>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="channel_name" label="Nombre del canal" />
                <TextField name="external_chat_id" label="Número del canal en Telegram" hint="Es negativo, por ejemplo -1001234567890." />
              </div>
              <SubmitButton variant="outline">Registrar canal</SubmitButton>
            </ActionForm>
          </Section>
          <h2 className="mb-3 mt-10 text-heading font-semibold">Creadores</h2>
          {creators.length === 0 && <Empty>No hay ningún creador.</Empty>}
          <ul className="space-y-3">
            {creators.map((c) => (
              <li key={c.id}>
                <details className="rounded-card border border-line bg-panel">
                  <summary className="flex min-h-14 cursor-pointer flex-wrap items-center gap-x-3 px-4 py-2">
                    <span className="font-medium">{c.name}</span>
                    <span className="ml-auto"><Badge label={c.agreement_reference ? "Con permiso anotado" : "Sin permiso anotado"} tone={c.agreement_reference ? "positive" : "warning"} /></span>
                  </summary>
                  <div className="border-t border-line p-4">
                    <ActionForm action={updateCreator} hidden={{ id: c.id }} label={`Editar ${c.name}`}>
                      <CreatorFields creator={c} />
                      <SubmitButton>Guardar</SubmitButton>
                    </ActionForm>
                  </div>
                </details>
              </li>
            ))}
          </ul>
          <Section title="Añadir un creador" className="mt-4">
            <ActionForm action={createCreator}>
              <CreatorFields />
              <SubmitButton variant="outline">Añadir creador</SubmitButton>
            </ActionForm>
          </Section>
        </>
      )}
    </div>
  );
}
