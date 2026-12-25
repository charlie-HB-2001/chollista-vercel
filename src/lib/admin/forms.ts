/** Lectura y validación de los formularios del panel. Funciones puras, con pruebas en tests/admin.test.ts. */
import { hasLink, LIMITS, parseAmazonUrl, parsePrice, validateAsin, type Result } from "../catalog/validators";
import { normalize } from "../format";

/** Respuesta de una acción: un mensaje y, si algo falla, el error de cada campo. */
export interface ActionState {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
}

interface TextOptions {
  max: number;
  /** Los textos que se publican no pueden llevar enlaces. */
  isPublic?: boolean;
}

const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" });

/** «2026-12-24T23:59» para un campo de fecha y hora, en hora de Madrid. */
export const toLocalInput = (iso: string | null) => (iso ? madrid.format(new Date(iso)).replace(" ", "T") : "");

/** Interpreta la hora escrita como hora de Madrid, con su cambio de verano e invierno. */
export function fromLocalInput(text: string): Result<string> {
  if (DATE_TIME.test(text)) {
    for (const offset of ["+01:00", "+02:00"]) {
      const date = new Date(`${text}:00${offset}`);
      if (!Number.isNaN(date.getTime()) && toLocalInput(date.toISOString()) === text) return { ok: true, value: date.toISOString() };
    }
  }
  return { ok: false, error: "Fecha u hora no válida" };
}

export function slugify(name: string): string {
  return normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
}

/** Admite un ASIN o la dirección completa de la ficha; la etiqueta de afiliado que traiga se descarta. */
export function parseAsinOrUrl(raw: string): Result<string> {
  if (!/[/:.]/.test(raw)) return validateAsin(raw);
  const url = parseAmazonUrl(raw);
  return url.ok ? { ok: true, value: url.value.asin } : url;
}

/** Lee un formulario anotando el error de cada campo en lugar de parar en el primero. */
export class FormReader {
  readonly errors: Record<string, string> = {};
  constructor(private readonly form: FormData) {}

  get valid() {
    return Object.keys(this.errors).length === 0;
  }
  fail(name: string, error: string) {
    this.errors[name] ??= error;
  }
  raw(name: string): string {
    const value = this.form.get(name);
    return typeof value === "string" ? value.trim() : "";
  }
  optional(name: string, { max, isPublic = false }: TextOptions): string | null {
    const value = this.raw(name).replace(/\r\n/g, "\n");
    if (value.length > max) this.fail(name, `Máximo ${max} caracteres (ahora ${value.length})`);
    if (isPublic && hasLink(value)) this.fail(name, "No puede llevar enlaces");
    return value || null;
  }
  text(name: string, options: TextOptions): string {
    const value = this.optional(name, options);
    if (value === null) this.fail(name, "Es obligatorio");
    return value ?? "";
  }
  oneOf<T extends string>(name: string, values: readonly T[]): T {
    const value = this.raw(name) as T;
    if (!values.includes(value)) this.fail(name, "Elige una opción de la lista");
    return value;
  }
  checked(name: string): boolean {
    return this.raw(name) === "on";
  }
  integer(name: string, { min, max }: { min: number; max: number }): number {
    const value = this.raw(name);
    const n = Number(value);
    if (!/^-?\d+$/.test(value) || !Number.isSafeInteger(n) || n < min || n > max) this.fail(name, `Número entero entre ${min} y ${max}`);
    return n;
  }
  id(name: string): string {
    const value = this.raw(name);
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value)) this.fail(name, "Elige una opción de la lista");
    return value;
  }
  dateTime(name: string): string | null {
    const value = this.raw(name);
    return value ? this.take(name, fromLocalInput(value)) : null;
  }
  price(name: string): number | null {
    const value = this.raw(name);
    return value ? this.take(name, parsePrice(value)) : null;
  }
  asin(name: string): string | null {
    const value = this.raw(name);
    return value ? this.take(name, parseAsinOrUrl(value)) : null;
  }
  private take<T>(name: string, result: Result<T>): T | null {
    if (result.ok) return result.value;
    this.fail(name, result.error);
    return null;
  }
}

export function readKeywords(f: FormReader): string[] {
  const keywords = [...new Set(f.raw("keywords").split(",").map((k) => k.trim()).filter(Boolean))];
  if (keywords.length > 30 || keywords.some((k) => k.length > 60 || hasLink(k))) f.fail("keywords", "Hasta 30 palabras de 60 caracteres, separadas por comas y sin enlaces");
  return keywords;
}

/** Campos editables de una ficha de producto. */
export function readProduct(f: FormReader, categoryIds: string[]) {
  return {
    name: f.text("name", { max: LIMITS.name, isPublic: true }),
    brand: f.optional("brand", { max: LIMITS.brand, isPublic: true }),
    description: f.text("description", { max: LIMITS.description, isPublic: true }),
    category_id: f.oneOf("category_id", categoryIds),
    subcategory: f.optional("subcategory", { max: LIMITS.subcategory, isPublic: true }),
    keywords: readKeywords(f),
    review_notes: f.optional("review_notes", { max: 1000 }),
  };
}

/** Textos y fechas de un chollo. */
export function readDeal(f: FormReader, categoryIds: string[]) {
  return {
    category_id: f.oneOf("category_id", categoryIds),
    headline: f.text("headline", { max: 160, isPublic: true }),
    summary: f.optional("summary", { max: 600, isPublic: true }),
    valid_until: f.dateTime("valid_until"),
  };
}

export const readHighlights = (f: FormReader): string[] => {
  const lines = (f.optional("highlights", { max: 600, isPublic: true }) ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length > 6) f.fail("highlights", "Máximo 6 puntos, uno por línea");
  return lines;
};
