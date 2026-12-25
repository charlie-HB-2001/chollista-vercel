import "server-only";
import { allRows } from "../all-rows";
import type { Db } from "./access";
import { rows } from "./queries";

/** Días que se suman en «Pulsaciones» y en «Completar fichas». */
export const CLICK_DAYS = 30;

/** Pulsaciones en «Ver en Amazon» de los últimos días. `clicks` es null si falta la migración 0010: sin ella, el resto del panel funciona igual. */
export async function recentClicks(db: Db) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
  const first = new Date(Date.parse(today) - (CLICK_DAYS - 1) * 86_400_000).toISOString().slice(0, 10);
  const result = await allRows((from, to) =>
    db.from("amazon_clicks").select("page, clicks, product_id, products(name)").gte("day", first).order("day").order("product_id").order("page").range(from, to),
  );
  const missing = result.error?.code === "PGRST205" || result.error?.code === "42P01";
  return { first, clicks: missing ? null : rows(result) };
}
