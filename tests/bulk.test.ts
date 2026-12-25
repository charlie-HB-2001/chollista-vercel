import { describe, expect, it } from "vitest";
import { parseChanges, readPatch } from "@/lib/admin/bulk";

const ID = "11111111-1111-4111-8111-111111111111";
const change = (values: Record<string, string>) => ({ id: ID, updatedAt: "2026-12-25T10:00:00Z", values });

describe("cambios de varios productos a la vez", () => {
  it("lee los cambios y descarta las filas sin tocar", () => {
    expect(parseChanges(JSON.stringify([change({ name: "Taza" }), { ...change({}), id: "otro" }]))).toEqual([change({ name: "Taza" })]);
  });

  it("rechaza lo que no ha enviado nuestra página", () => {
    const bad = ["", "{}", "[null]", "[1]", JSON.stringify([{ id: ID }]), JSON.stringify([{ ...change({}), values: null }]), JSON.stringify([change({ asin: "B07XLML2YS" })]), JSON.stringify([{ ...change({}), values: { name: 3 } }])];
    for (const raw of bad) expect(parseChanges(raw), raw).toBeNull();
    // El mismo producto dos veces: no se sabría cuál vale.
    expect(parseChanges(JSON.stringify([change({ name: "Taza" }), change({ name: "Vaso" })]))).toBeNull();
  });

  it("solo devuelve los campos tocados", () => {
    expect(readPatch(change({ brand: " " }), ["cocina"])).toEqual({ patch: { brand: null }, errors: {} });
    expect(readPatch(change({ category_id: "cocina", status: "archived", keywords: "té, café, té" }), ["cocina"])).toEqual({ patch: { category_id: "cocina", status: "archived", keywords: ["té", "café"] }, errors: {} });
  });

  it("aplica las mismas reglas que la ficha", () => {
    const { errors } = readPatch({ ...change({ name: "", description: "www.example.com", category_id: "inventada", status: "borrado", keywords: "x".repeat(61) }), id: "1" }, ["cocina"]);
    expect(Object.keys(errors).sort()).toEqual(["category_id", "description", "id", "keywords", "name", "status"]);
  });
});
