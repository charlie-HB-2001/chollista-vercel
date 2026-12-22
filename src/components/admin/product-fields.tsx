import { LIMITS } from "@/lib/catalog/validators";
import type { Row } from "@/lib/admin/database.types";
import { SelectField, TextArea, TextField, type Option } from "./form";

export function ProductFields({ product, categories }: { product?: Row<"products">; categories: Option[] }) {
  return (
    <>
      <TextField name="name" label="Título" defaultValue={product?.name} maxLength={LIMITS.name} />
      <TextArea name="description" label="Descripción" hint={`Redacción propia, sin enlaces. Máximo ${LIMITS.description} caracteres.`} defaultValue={product?.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="brand" label="Marca" defaultValue={product?.brand ?? ""} maxLength={LIMITS.brand} />
        <SelectField name="category_id" label="Categoría" options={categories} defaultValue={product?.category_id} placeholder={product ? undefined : "Elige una"} />
        <TextField name="subcategory" label="Subcategoría" defaultValue={product?.subcategory ?? ""} maxLength={LIMITS.subcategory} />
        <TextField name="keywords" label="Palabras clave" hint="Separadas por comas. Solo ayudan a buscar." defaultValue={product?.keywords.join(", ")} />
      </div>
      <TextArea name="review_notes" label="Notas internas" hint="No se publican." rows={2} defaultValue={product?.review_notes ?? ""} />
    </>
  );
}
