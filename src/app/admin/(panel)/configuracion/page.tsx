import type { Metadata } from "next";
import { AdminHeader, Badge, RowItem, Rows } from "@/components/admin/ui";
import { associateTag } from "@/lib/amazon";
import { ownerComplete } from "@/lib/legal";
import { site } from "@/lib/site";
import { aliexpressStatus, awinStatus, type StoreStatus } from "@/lib/store-status";
import { requirePanel } from "@/lib/admin/access";
import { supabaseConfig } from "@/lib/admin/config";
import { telegramConfig } from "@/lib/telegram/config";

export const metadata: Metadata = { title: "Configuración" };
export const instant = false;

const storeLabels: Record<StoreStatus["state"], string> = { off: "Sin configurar", ok: "Funciona", error: "No funciona" };
const store = (title: string, { state, detail }: StoreStatus) => ({ title, detail, on: state === "ok", label: storeLabels[state] });

export default async function SettingsPage() {
  await requirePanel("owner");
  const amazon = !!process.env.AMAZON_CREATORS_CREDENTIAL_ID && !!process.env.AMAZON_CREATORS_CREDENTIAL_SECRET;
  const { botToken, webhookSecret, databaseUrl } = telegramConfig();
  const telegram = !!(botToken && webhookSecret && databaseUrl);
  const [aliexpress, awin] = await Promise.all([aliexpressStatus(), awinStatus()]);
  const items: { title: string; detail: string; on: boolean; label: string }[] = [
    { title: "Base de datos", detail: supabaseConfig ? `Proyecto ${new URL(supabaseConfig.url).hostname.split(".")[0]}` : "", on: true, label: "Conectada al panel" },
    { title: "Catálogo de la web pública", detail: "Se lee de esta misma base de datos. Se actualiza al guardar en el panel y, como máximo, cada hora.", on: true, label: "Conectado" },
    { title: "Etiqueta de afiliado", detail: associateTag() ?? "NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG está vacía", on: !!associateTag(), label: associateTag() ? "Configurada" : "Sin etiqueta" },
    { title: "Precios de Amazon", detail: "AMAZON_CREATORS_CREDENTIAL_ID y AMAZON_CREATORS_CREDENTIAL_SECRET", on: amazon, label: amazon ? "Configurados" : "Sin configurar" },
    store("AliExpress", aliexpress),
    store("Awin", awin),
    { title: "Datos del titular", detail: "LEGAL_OWNER_NAME, LEGAL_OWNER_NIF, LEGAL_OWNER_ADDRESS y LEGAL_CONTACT_EMAIL", on: ownerComplete, label: ownerComplete ? "Configurados" : "Incompletos" },
    { title: "Telegram", detail: "TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET y AUTOMATION_DATABASE_URL. Se conecta en Creadores y canales.", on: telegram, label: telegram ? "Configurado" : "Sin configurar" },
    { title: "Dirección de la web", detail: site.url, on: true, label: "Activa" },
  ];
  return (
    <div className="max-w-4xl">
      <AdminHeader title="Configuración" description="Qué está conectado. Se cambia en Vercel, en Settings, Environment Variables, y hace falta volver a desplegar. Aquí nunca se muestra el valor de una clave." />
      <Rows label="Configuración">
        {items.map((i) => <RowItem key={i.title} title={i.title} detail={<span className="break-words">{i.detail}</span>} badges={<Badge label={i.label} tone={i.on ? "positive" : "warning"} />} />)}
      </Rows>
    </div>
  );
}
