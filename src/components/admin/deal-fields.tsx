import { toLocalInput } from "@/lib/admin/forms";
import type { Row } from "@/lib/admin/database.types";
import { EndField } from "./end-field";
import { SelectField, TextArea, TextField, type Option } from "./form";

type Deal = Pick<Row<"deals">, "headline" | "summary" | "category_id" | "valid_until">;

/** Campos comunes al crear, editar o aprobar un chollo. */
export function DealFields({ deal, categories, suggestedEnd }: { deal?: Partial<Deal>; categories: Option[]; suggestedEnd?: string | null }) {
  return (
    <>
      <TextField name="headline" label="Titular" defaultValue={deal?.headline} maxLength={160} hint="Redacción propia, sin precio ni enlaces." />
      <TextArea name="summary" label="Resumen" defaultValue={deal?.summary ?? ""} hint="Sin enlaces, máximo 600 caracteres." />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="category_id" label="Categoría" options={categories} defaultValue={deal?.category_id} placeholder={deal?.category_id ? undefined : "Elige una"} />
        <EndField defaultValue={toLocalInput(deal?.valid_until ?? null)} suggested={suggestedEnd} />
      </div>
    </>
  );
}

export function DealExtraFields({ highlights = [], source = "" }: { highlights?: string[]; source?: string }) {
  return (
    <>
      <TextArea name="highlights" label="Puntos destacados" hint="Uno por línea, hasta 6." defaultValue={highlights.join("\n")} />
      <TextField name="source_reference" label="De dónde sale" hint="Referencia interna, no se publica." defaultValue={source} />
    </>
  );
}
