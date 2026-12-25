import "server-only";
import { notFound } from "next/navigation";
import { allRows } from "../all-rows";
import { normalize } from "../format";
import type { Db } from "./access";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const PAGE_SIZE = 50;

/** Parámetros de la dirección como texto; los repetidos o ausentes quedan vacíos. */
export async function readParams<K extends string>(params: SearchParams, ...names: K[]): Promise<Record<K, string>> {
  const all = await params;
  return Object.fromEntries(names.map((n) => [n, typeof all[n] === "string" ? all[n].trim().slice(0, 200) : ""])) as Record<K, string>;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Lo marcado o recién publicado, separado por comas. Se lee aparte porque ocupa más que un filtro. */
export const readIds = (value: string | string[] | undefined) => (typeof value === "string" ? [...new Set(value.split(","))].filter((id) => UUID.test(id)).slice(0, PAGE_SIZE) : []);

/** Mensaje de la cola desde el que se ha llegado a otra pantalla (`?mensaje=`), o null si no hay o no existe. */
export async function linkedPost(db: Db, id: string) {
  if (!UUID.test(id)) return null;
  const { data } = await db.from("source_posts").select("id, text, links").eq("id", id).maybeSingle();
  return data;
}

/** Devuelve los datos de una consulta o lanza un error que recoge la página de error del panel. */
export function rows<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error || result.data === null) throw new Error("No se han podido leer los datos del panel", { cause: result.error });
  return result.data;
}

/** Como `rows`, pero para una ficha: si no existe, 404. Un identificador mal escrito tampoco existe. */
export function one<T>(result: { data: T | null; error: { code?: string; message: string } | null }): T {
  if (result.error?.code === "22P02") notFound();
  if (result.error) throw new Error("No se han podido leer los datos del panel", { cause: result.error });
  return result.data ?? notFound();
}

export const matches = (query: string, ...values: (string | null | undefined)[]) => {
  const text = normalize(values.filter(Boolean).join(" "));
  return normalize(query).split(/\s+/).every((word) => text.includes(word));
};

/** Una página de una lista ya filtrada. */
export function paginate<T>(items: T[], raw: string) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.trunc(Number(raw)) || 1), pages);
  return { page, pages, items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

export const withParams = (path: string, params: Record<string, string | number>) => {
  const search = new URLSearchParams(Object.entries(params).flatMap(([k, v]) => (v ? [[k, String(v)]] : [])));
  return search.size ? `${path}?${search}` : path;
};

export async function categoryOptions(db: Db) {
  return rows(await db.from("categories").select("id, name").order("sort_order")).map((c) => ({ value: c.id, label: c.name }));
}

export async function productList(db: Db) {
  return rows(await allRows((from, to) => db.from("products").select("id, name, asin, brand, category_id, status, link_status").order("name").order("id").range(from, to)));
}

export const productOption = (p: { id: string; name: string; asin: string | null }) => ({ value: p.id, label: p.asin ? `${p.name} (${p.asin})` : p.name });

export async function productOptions(db: Db) {
  return (await productList(db)).map(productOption);
}
