import { owner, ownerComplete } from "@/lib/legal";

export function OwnerDetails() {
  const rows = [
    ["Titular", owner.name],
    ["NIF", owner.nif],
    ["Domicilio", owner.address],
    ["Correo electrónico", owner.email],
  ] as const;
  return (
    <>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[10rem_1fr]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium text-ink">{label}</dt>
            <dd className="break-words">
              {value === null ? "Pendiente de completar" : label === "Correo electrónico" ? <a href={`mailto:${value}`}>{value}</a> : value}
            </dd>
          </div>
        ))}
      </dl>
      {!ownerComplete && <p className="mt-3">Estamos completando los datos identificativos del titular de esta web.</p>}
    </>
  );
}
