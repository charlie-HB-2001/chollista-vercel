import { describe, expect, it } from "vitest";
import { databaseUrlProblem, explainDatabaseError, projectRef } from "@/lib/telegram/diagnosis";

// Proyecto, usuario y contraseñas inventados.
const REF = "abcdefghijklmnopqrst";
const HOST = "aws-0-eu-central-1.pooler.supabase.com:6543/postgres";
const problem = (url: string) => databaseUrlProblem(url, REF);

describe("dirección de la base de datos de la automatización", () => {
  it("da por buena la dirección «Transaction pooler» y una base local", () => {
    expect(problem(`postgresql://chollista_web.${REF}:secreta123@${HOST}`)).toBeNull();
    expect(databaseUrlProblem("postgresql://chollista_web:secreta123@127.0.0.1:54322/postgres", null)).toBeNull();
  });

  it.each([
    [`postgresql://chollista_web:secreta123@${HOST}`, /falta el identificador/],
    [`postgresql://chollista_web.zzzzzzzzzzzzzzzzzzzz:secreta123@${HOST}`, /otro proyecto/],
    [`postgresql://postgres.${REF}:secreta123@${HOST}`, /permiso para todo/],
    [`postgresql://chollista_web.${REF}:[YOUR-PASSWORD]@${HOST}`, /texto de ejemplo/],
    [`postgresql://chollista_web.${REF}@${HOST}`, /falta la contraseña/],
    [`postgresql://chollista_web.${REF}:secreta%zz@${HOST}`, /símbolo en la contraseña/],
    [`postgresql://chollista_web:secreta123@db.${REF}.supabase.co:5432/postgres`, /conexión directa/],
    ["secreta123", /empezar por postgresql/],
  ])("explica qué falla en %s sin repetir la contraseña", (url, expected) => {
    expect(problem(url)).toMatch(expected);
    expect(problem(url)).not.toContain("secreta");
  });

  it("saca el proyecto de la dirección pública", () => {
    expect(projectRef(`https://${REF}.supabase.co`)).toBe(REF);
    expect(projectRef("http://127.0.0.1:54321")).toBeNull();
    expect(projectRef(undefined)).toBeNull();
  });
});

describe("fallos de conexión", () => {
  it.each([
    [{ code: "28P01", message: 'password authentication failed for user "chollista_web"' }, /rechaza la contraseña/],
    [{ code: "XX000", message: "Tenant or user not found" }, /no reconoce el usuario/],
    [{ code: "XX000", message: "Circuit breaker open: Too many authentication errors" }, /demasiados intentos/],
    [{ code: "42883", message: "function does not exist" }, /migración 0006/],
    [{ code: "42501", message: "permission denied" }, /chollista_automation/],
    [{ code: "CONNECT_TIMEOUT", message: "write CONNECT_TIMEOUT" }, /no responde/],
  ])("explica %o", (error, expected) => expect(explainDatabaseError(error)).toMatch(expected));

  it("no copia un error desconocido, que podría llevar datos", () => {
    expect(explainDatabaseError(new Error("clave secreta123"))).not.toContain("secreta123");
    expect(explainDatabaseError(null)).toMatch(/desconocido/);
  });
});
