/**
 * Cola de mensajes en Supabase. Usa un usuario propio que no puede leer ni escribir
 * tablas: solo ejecutar las funciones de supabase/migrations/0003, 0006 a 0009, 0011, 0012, 0014 y 0015.
 */
import "server-only";
import type { Product } from "../types";
import { openConnection } from "./connection";
import type { GroupOffer, GroupOutcome, GroupProduct } from "./group";
import type { AlertState } from "./alerts";
import type { DueDigest } from "./digest";
import type { LimitedMessage } from "./recover";
import type { ReplyTarget } from "./replies";
import type { Correction, CorrectionResult } from "./moderation";
import type { BotMembership, ChannelPost, GroupMessage, GroupMove } from "./update";

export type IngestResult = "recorded" | "updated" | "unchanged" | "outdated" | "duplicate" | "unauthorized";

export interface ClaimedPost {
  id: string;
  revision: number;
  autoPublish: boolean;
  text: string;
  links: string[];
  forwarded: boolean;
}

export type ReviewProduct = Pick<Product, "id" | "asin" | "status" | "linkStatus">;

export interface ChannelResult {
  outcome: "published" | "existing" | "needs_name" | "blocked" | "outdated" | "manual";
  slug: string | null;
  name: string | null;
  /** Mensaje al que hay que contestar; null si el canal no quiere respuestas. */
  replyTo: ReplyTarget | null;
}

export interface SeveralResult {
  outcome: "done" | "outdated" | "manual";
  items: { asin: string; outcome: "published" | "existing" | "needs_name" | "blocked"; slug: string | null; name: string | null }[];
  replyTo: ReplyTarget | null;
}

export interface Queue {
  /** Lanza un error si no se puede conectar o si faltan funciones o permisos. No escribe nada. */
  check(): Promise<void>;
  membership(m: BotMembership): Promise<string>;
  ingest(p: ChannelPost): Promise<IngestResult>;
  claim(limit: number): Promise<ClaimedPost[]>;
  products(asins: string[]): Promise<ReviewProduct[]>;
  sendToReview(post: ClaimedPost, asin: string | null, reasons: string[]): Promise<void>;
  retry(post: ClaimedPost, error: string): Promise<void>;
  /** Descarta el mensaje: no da nada que publicar. */
  skip(post: ClaimedPost, reasons: string[]): Promise<void>;
  publishChannelProduct(post: ClaimedPost, p: GroupProduct): Promise<ChannelResult>;
  /** Lo mismo con varios productos de un mismo mensaje. Si alguno queda sin nombre, el mensaje no sale de la cola. */
  publishChannelProducts(post: ClaimedPost, products: GroupProduct[]): Promise<SeveralResult>;
  /** Anota un fallo donde el propietario lo ve: Automatizaciones, en el panel. */
  logError(message: string): Promise<void>;
  /** Anota lo que ha ido bien, en la misma pantalla y con una sola consulta. */
  logActivity(...messages: string[]): Promise<void>;
  alertState(): Promise<AlertState>;
  /** Reserva un aviso de avería; false si no toca enviarlo. */
  claimAlert(problems: string): Promise<boolean>;
  /** Grupos a los que hoy les toca el resumen. */
  dueDigests(): Promise<DueDigest[]>;
  /** Reserva el resumen de un grupo; false si ya no toca. */
  claimDigest(chatId: number): Promise<boolean>;
  /** Anota el servidor de un enlace que el bot no ha entendido. */
  reportUnknownLink(chatId: number, host: string): Promise<void>;
  moveGroup(m: GroupMove): Promise<void>;
  groupIsActive(chatId: number): Promise<boolean>;
  correctGroupProduct(chatId: number, c: Correction): Promise<CorrectionResult>;
  /** Mensajes de un grupo que rechazó el antiguo límite diario. Cada uno se entrega una sola vez. */
  takeLimited(): Promise<LimitedMessage[]>;
  publishGroupProduct(m: GroupMessage, p: GroupProduct): Promise<{ outcome: GroupOutcome; slug: string | null; name: string | null }>;
  /** Lo mismo con un producto de otra tienda. */
  publishGroupOffer(m: GroupMessage, p: GroupOffer): Promise<{ outcome: GroupOutcome; slug: string | null; name: string | null }>;
}

export function openQueue(databaseUrl: string): Queue {
  const db = openConnection(databaseUrl);
  return {
    async check() {
      const [row] = await db.retry((sql) => sql`
        select bool_and(has_function_privilege(f, 'execute')) as allowed
        from unnest(array[
          'public.ingest_channel_post(bigint, bigint, bigint, text, timestamptz, text, text[], boolean)',
          'public.claim_source_posts(integer)',
          'public.products_for_review(text[])',
          'public.publish_group_product(bigint, bigint, bigint, text, text, text, text)'
        ]) as f`);
      if (!row.allowed) throw Object.assign(new Error("Faltan permisos"), { code: "42501" });
    },
    async membership(m) {
      const [row] = await db.retry((sql) =>
        m.isGroup
          ? sql`select public.record_bot_group(${m.chatId}::bigint, ${m.channelName}, ${m.isMember}) as result`
          : sql`select public.record_bot_membership(${m.chatId}::bigint, ${m.channelName}, ${m.isMember}) as result`,
      );
      return row.result;
    },
    async ingest(p) {
      const [row] = await db.retry((sql) => sql`
        select public.ingest_channel_post(${p.updateId}::bigint, ${p.chatId}::bigint, ${p.messageId}::bigint, ${p.kind},
          ${p.sentAt}::timestamptz, ${p.text}, ${p.links}::text[], ${p.forwarded}) as result`);
      return row.result;
    },
    async claim(limit) {
      const rows = await db.sql()`select id, revision, auto_publish, text, links, forwarded from public.claim_source_posts(${limit}::int)`;
      return rows.map((r) => ({ id: r.id, revision: r.revision, autoPublish: r.auto_publish, text: r.text, links: r.links, forwarded: r.forwarded }));
    },
    async products(asins) {
      const rows = await db.sql()`select id, asin, status, link_status from public.products_for_review(${asins}::text[])`;
      return rows.map((r) => ({ id: r.id, asin: r.asin, status: r.status, linkStatus: r.link_status }));
    },
    async sendToReview(post, asin, reasons) {
      await db.sql()`select public.send_to_review(${post.id}::uuid, ${post.revision}::int, ${asin}::text, ${reasons}::text[])`;
    },
    async retry(post, error) {
      await db.sql()`select public.retry_source_post(${post.id}::uuid, ${post.revision}::int, ${error})`;
    },
    async skip(post, reasons) {
      await db.sql()`select public.skip_source_post(${post.id}::uuid, ${post.revision}::int, ${reasons}::text[])`;
    },
    async publishChannelProduct(post, p) {
      const [row] = await db.sql()`
        select outcome, product_slug, product_name, chat_id, message_id
        from public.publish_channel_product(${post.id}::uuid, ${post.revision}::int, ${p.asin}, ${p.name}::text, ${p.slug}::text, ${p.categoryId})`;
      const replyTo = row.chat_id === null ? null : { chatId: Number(row.chat_id), messageId: Number(row.message_id) };
      return { outcome: row.outcome, slug: row.product_slug, name: row.product_name, replyTo };
    },
    async publishChannelProducts(post, products) {
      const wanted = products.map((p) => ({ asin: p.asin, name: p.name, slug: p.slug, category_id: p.categoryId }));
      const [row] = await db.sql()`select outcome, items, chat_id, message_id from public.publish_channel_products(${post.id}::uuid, ${post.revision}::int, ${db.sql().json(wanted)}::jsonb)`;
      return { outcome: row.outcome, items: row.items, replyTo: row.chat_id === null ? null : { chatId: Number(row.chat_id), messageId: Number(row.message_id) } };
    },
    async logError(message) {
      await db.sql()`select public.log_automation('telegram', 'error', ${message})`;
    },
    async logActivity(...messages) {
      await db.sql()`select public.log_automation('conversacion', 'ok', m) from unnest(${messages}::text[]) as m`;
    },
    async alertState() {
      const [row] = await db.sql()`select enabled, group_ids, stuck, unknown_links from public.bot_alert_state()`;
      return { enabled: row.enabled, groupIds: row.group_ids.map(Number), stuck: row.stuck, unknownLinks: row.unknown_links };
    },
    async claimAlert(problems) {
      const [row] = await db.sql()`select public.claim_bot_alert(${problems}) as claimed`;
      return row.claimed;
    },
    async dueDigests() {
      const rows = await db.sql()`select chat_id, since from public.due_group_digests()`;
      return rows.map((r) => ({ chatId: Number(r.chat_id), since: r.since }));
    },
    async claimDigest(chatId) {
      const [row] = await db.sql()`select public.claim_group_digest(${chatId}::bigint) as claimed`;
      return row.claimed;
    },
    async reportUnknownLink(chatId, host) {
      await db.sql()`select public.report_unknown_link(${chatId}::bigint, ${host})`;
    },
    async moveGroup(m) {
      await db.retry((sql) => sql`select public.move_bot_group(${m.from}::bigint, ${m.to}::bigint)`);
    },
    async groupIsActive(chatId) {
      const [row] = await db.retry((sql) => sql`select public.group_is_active(${chatId}::bigint) as active`);
      return row.active;
    },
    async correctGroupProduct(chatId, c) {
      const [row] = await db.sql()`
        select outcome, product_name from public.correct_group_product(${chatId}::bigint, ${c.slug}, ${c.name}::text, ${c.categoryId}::text, ${c.retire})`;
      return { outcome: row.outcome, name: row.product_name };
    },
    async takeLimited() {
      const rows = await db.sql()`select chat_id, message_id, update_id from public.take_limited_messages()`;
      return rows.map((r) => ({ chatId: Number(r.chat_id), messageId: Number(r.message_id), updateId: Number(r.update_id) }));
    },
    async publishGroupProduct(m, p) {
      const [row] = await db.sql()`
        select outcome, product_slug, product_name
        from public.publish_group_product(${m.updateId}::bigint, ${m.chatId}::bigint, ${m.messageId}::bigint, ${p.asin}, ${p.name}::text, ${p.slug}::text, ${p.categoryId})`;
      return { outcome: row.outcome, slug: row.product_slug, name: row.product_name };
    },
    async publishGroupOffer(m, p) {
      const [row] = await db.sql()`
        select outcome, product_slug, product_name
        from public.publish_group_offer(${m.updateId}::bigint, ${m.chatId}::bigint, ${m.messageId}::bigint, ${p.store}, ${p.url}, ${p.affiliateUrl}, ${p.name}, ${p.slug}, ${p.categoryId})`;
      return { outcome: row.outcome, slug: row.product_slug, name: row.product_name };
    },
  };
}
