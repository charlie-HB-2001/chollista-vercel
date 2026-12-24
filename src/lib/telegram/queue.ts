/**
 * Cola de mensajes en Supabase. Usa un usuario propio que no puede leer ni escribir
 * tablas: solo ejecutar las funciones de supabase/migrations/0003 y 0006.
 */
import "server-only";
import postgres from "postgres";
import type { Product } from "../types";
import type { BotMembership, ChannelPost } from "./update";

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

export interface Queue {
  /** Lanza un error si no se puede conectar o si faltan funciones o permisos. No escribe nada. */
  check(): Promise<void>;
  membership(m: BotMembership): Promise<string>;
  ingest(p: ChannelPost): Promise<IngestResult>;
  claim(limit: number): Promise<ClaimedPost[]>;
  products(asins: string[]): Promise<ReviewProduct[]>;
  sendToReview(post: ClaimedPost, asin: string | null, reasons: string[]): Promise<void>;
  retry(post: ClaimedPost, error: string): Promise<void>;
}

const isLocal = (url: string) => /@(localhost|127\.0\.0\.1)[:/]/.test(url);

/** Una sola conexión, que se cierra sola: Telegram envía los avisos de uno en uno. */
export function openQueue(databaseUrl: string): Queue {
  const sql = postgres(databaseUrl, { max: 1, prepare: false, idle_timeout: 10, connect_timeout: 10, ssl: isLocal(databaseUrl) ? false : "require", onnotice: () => {} });
  return {
    async check() {
      const [row] = await sql`
        select bool_and(has_function_privilege(f, 'execute')) as allowed
        from unnest(array[
          'public.ingest_channel_post(bigint, bigint, bigint, text, timestamptz, text, text[], boolean)',
          'public.claim_source_posts(integer)',
          'public.products_for_review(text[])'
        ]) as f`;
      if (!row.allowed) throw Object.assign(new Error("Faltan permisos"), { code: "42501" });
    },
    async membership(m) {
      const [row] = await sql`select public.record_bot_membership(${m.chatId}::bigint, ${m.channelName}, ${m.isMember}) as result`;
      return row.result;
    },
    async ingest(p) {
      const [row] = await sql`
        select public.ingest_channel_post(${p.updateId}::bigint, ${p.chatId}::bigint, ${p.messageId}::bigint, ${p.kind},
          ${p.sentAt}::timestamptz, ${p.text}, ${p.links}::text[], ${p.forwarded}) as result`;
      return row.result;
    },
    async claim(limit) {
      const rows = await sql`select id, revision, auto_publish, text, links, forwarded from public.claim_source_posts(${limit}::int)`;
      return rows.map((r) => ({ id: r.id, revision: r.revision, autoPublish: r.auto_publish, text: r.text, links: r.links, forwarded: r.forwarded }));
    },
    async products(asins) {
      const rows = await sql`select id, asin, status, link_status from public.products_for_review(${asins}::text[])`;
      return rows.map((r) => ({ id: r.id, asin: r.asin, status: r.status, linkStatus: r.link_status }));
    },
    async sendToReview(post, asin, reasons) {
      await sql`select public.send_to_review(${post.id}::uuid, ${post.revision}::int, ${asin}::text, ${reasons}::text[])`;
    },
    async retry(post, error) {
      await sql`select public.retry_source_post(${post.id}::uuid, ${post.revision}::int, ${error})`;
    },
  };
}
