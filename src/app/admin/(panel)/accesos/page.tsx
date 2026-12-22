import type { Metadata } from "next";
import { setRole } from "@/app/admin/_acciones/propietario";
import { ActionButton } from "@/components/admin/form";
import { AdminHeader, Badge, Notice, RowItem, Rows } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { requirePanel } from "@/lib/admin/access";
import { roleLabel } from "@/lib/admin/labels";
import { rows } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Accesos" };
export const instant = false;

export default async function UsersPage() {
  const { db, userId } = await requirePanel("owner");
  const users = rows(await db.rpc("panel_users"));
  return (
    <div className="max-w-4xl">
      <AdminHeader title="Accesos" description="Un editor cambia el catálogo y decide en la cola. El propietario, además, autoriza canales, registra enlaces, da accesos y ve la auditoría." />
      <Notice>
        Las cuentas se crean en Supabase, en Authentication, Users, «Add user». Al crearlas aparecen aquí sin acceso, y tú decides qué pueden hacer. Quitar el acceso no borra la cuenta.
      </Notice>
      <Rows label="Cuentas">
        {users.map((u) => (
          <RowItem
            key={u.id}
            title={u.email}
            detail={[u.last_sign_in_at ? `Última entrada: ${formatDateTime(u.last_sign_in_at)}` : "No ha entrado nunca", u.second_factor ? "Con verificación en dos pasos" : "Sin verificación en dos pasos"].join(" · ")}
            badges={<Badge label={u.role ? roleLabel[u.role] : "Sin acceso"} tone={u.role ? "positive" : "neutral"} />}
            actions={
              u.id === userId ? <span className="text-label text-muted">Eres tú</span> : (
                <>
                  {u.role !== "editor" && <ActionButton action={setRole} fields={{ user_id: u.id, role: "editor" }} describe={u.email}>Hacer editor</ActionButton>}
                  {u.role !== "owner" && <ActionButton action={setRole} fields={{ user_id: u.id, role: "owner" }} describe={u.email} confirm="Podrá hacer lo mismo que tú, incluso quitarte el acceso.">Hacer propietario</ActionButton>}
                  {u.role && <ActionButton action={setRole} fields={{ user_id: u.id, role: "none" }} describe={u.email} confirm="Dejará de poder usar el panel.">Quitar acceso</ActionButton>}
                </>
              )
            }
          />
        ))}
      </Rows>
    </div>
  );
}
