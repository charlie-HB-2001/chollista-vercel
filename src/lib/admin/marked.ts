/** Cambios a la vez sobre los registros marcados en un listado. Funciones puras, con pruebas en tests/marked.test.ts. */
import type { Enum } from "./database.types";
import { endOfDay } from "./end-date";
import { fromLocalInput } from "./forms";

export const MAX_MARKED = 50;

export interface Marked {
  id: string;
  updatedAt: string;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const writeMarked = (items: Marked[]) => items.map((x) => `${x.id}|${x.updatedAt}`).join(",");

/** null si no tiene la forma esperada: no lo ha enviado nuestra página. */
export function readMarked(raw: string): Marked[] | null {
  const items = raw.split(",").filter(Boolean).map((text) => {
    const [id, updatedAt = ""] = text.split("|");
    return { id, updatedAt };
  });
  if (!items.every((x) => UUID.test(x.id) && !Number.isNaN(Date.parse(x.updatedAt)))) return null;
  return new Set(items.map((x) => x.id)).size === items.length ? items : null;
}

/** Fechas de fin que se pueden poner a varios chollos: días desde hoy, o quitarla. */
export const endChoices = [
  { value: "0", label: "Hoy a las 23:59" },
  { value: "1", label: "Mañana a las 23:59" },
  { value: "3", label: "Dentro de 3 días" },
  { value: "7", label: "Dentro de 7 días" },
  { value: "sin-fecha", label: "Sin fecha de fin" },
];

export const dealStatusChoices = [
  { value: "published", label: "Publicar" },
  { value: "pending", label: "Pausar" },
  { value: "expired", label: "Marcar como caducado" },
  { value: "unavailable", label: "Retirar" },
] satisfies { value: Enum<"deal_status">; label: string }[];
export type DealStatusChoice = (typeof dealStatusChoices)[number]["value"];

/** Un chollo solo se publica si su producto se puede enseñar y no ha caducado. Devuelve el motivo si no se puede. */
export function whyNotPublishable(product: { status: string; link_status: string } | null, validUntil: string | null, now: number): string | null {
  if (validUntil && Date.parse(validUntil) <= now) return "La fecha de fin ya ha pasado. Cámbiala antes de publicar.";
  if (product?.status !== "active") return "El producto no está activo. Actívalo antes de publicar el chollo.";
  if (product.link_status === "pending_review") return "El enlace del producto está sin verificar. Compruébalo antes de publicar el chollo.";
  return null;
}

interface Deal {
  published_at: string | null;
  valid_until: string | null;
  products: { status: string; link_status: string } | null;
}

/** Lo que hay que guardar en un chollo, o por qué no se puede. La fecha nueva cuenta al publicar. */
export function dealChange(deal: Deal, { end, status }: { end: string; status: DealStatusChoice | "" }, now: number) {
  const patch: { valid_until?: string | null; status?: DealStatusChoice; published_at?: string } = {};
  if (end === "sin-fecha") patch.valid_until = null;
  else if (end) {
    const date = fromLocalInput(endOfDay(now, Number(end)));
    if (!date.ok) return { error: date.error };
    patch.valid_until = date.value;
  }
  if (status) {
    patch.status = status;
    if (status === "published") {
      const error = whyNotPublishable(deal.products, patch.valid_until === undefined ? deal.valid_until : patch.valid_until, now);
      if (error) return { error };
      if (!deal.published_at) patch.published_at = new Date(now).toISOString();
    }
  }
  return { patch };
}
