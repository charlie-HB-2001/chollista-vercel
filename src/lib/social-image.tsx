import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { groupOf, type GroupId } from "@/data/category-groups";
import type { Guide } from "@/data/guides";
import type { Tool } from "@/data/tools";
import type { PublicProduct } from "./types";

/** Imagen que enseñan WhatsApp, Telegram o X al compartir un enlace. No admite clases de Tailwind. */
export const socialImageSize = { width: 1200, height: 630 };

/** Los mismos tonos que globals.css: lo comprueba tests/social.test.ts. */
export const tones: Record<GroupId | "acento", { text: string; soft: string }> = {
  tecnologia: { text: "#285ab0", soft: "#e5eefd" },
  hogar: { text: "#0d655d", soft: "#dff3ef" },
  cocina: { text: "#97451a", soft: "#fdeadf" },
  belleza: { text: "#a1385a", soft: "#fce8ef" },
  "cuidado-personal": { text: "#5a45aa", soft: "#ece9fb" },
  "ninos-familia": { text: "#56641a", soft: "#eff3d8" },
  alimentacion: { text: "#7a5200", soft: "#fbefcf" },
  moda: { text: "#86358c", soft: "#f8e8f9" },
  acento: { text: "#1f4c9c", soft: "#e5eefd" },
};
const INK = "#1c2739";
const MUTED = "#4b5a72";

const logo = async () => `data:image/png;base64,${(await readFile(join(process.cwd(), "public/logo-mark.png"))).toString("base64")}`;

const frame = { width: "100%", height: "100%", display: "flex", background: "#ffffff", color: INK } as const;
/** Un nombre largo se reduce para que quepa en cuatro líneas. */
const titleSize = (title: string) => (title.length > 60 ? 50 : title.length > 34 ? 60 : 72);

async function card({ group, label, title, text, picture }: { group: GroupId | null; label: string; title: string; text?: string; /** Dibujo en lugar del logo. */ picture?: string }): Promise<ImageResponse> {
  const tone = tones[group ?? "acento"];
  const src = picture ?? (await logo());
  return new ImageResponse(
    (
      <div style={frame}>
        <div style={{ width: 400, height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: tone.soft }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- como arriba */}
          <img src={src} width={230} height={230} alt="" />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "70px 64px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontSize: 32, color: tone.text }}>{label}</div>
            <div style={{ fontSize: titleSize(title), lineHeight: 1.12, letterSpacing: -2 }}>{title}</div>
            {text && <div style={{ fontSize: 36, lineHeight: 1.35, color: MUTED }}>{text}</div>}
          </div>
          <div style={{ fontSize: 40, letterSpacing: -0.5 }}>Chollista</div>
        </div>
      </div>
    ),
    // El nombre se puede cambiar en el panel: la copia no dura un año, como por defecto, sino un día.
    { ...socialImageSize, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}

export const productImage = (product: PublicProduct, categoryName: string) =>
  card({ group: groupOf(product.categoryId), label: product.brand ? `${categoryName} · ${product.brand}` : categoryName, title: product.name });

export const guideImage = (guide: Guide) => card({ group: guide.group, label: "Guía de compra", title: guide.title });

/** La misma para todas las listas: el servidor no sabe qué productos llevan. */
export const listImage = () => card({ group: null, label: "Lista compartida", title: "Te han enviado una lista de productos" });

/** El icono «Gift» de lucide-react, que aquí no se puede usar como componente. */
const gift = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="230" height="230" viewBox="0 0 24 24" fill="none" stroke="${tones.acento.text}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>`,
).toString("base64")}`;

export const toolImage = (tool: Tool) => card({ group: null, label: "Herramienta gratis", title: tool.title, ...(tool.slug === "amigo-invisible" && { picture: gift }) });

export const giftImage = () => card({ group: null, label: "Selección de regalos", title: "Ideas para Reyes", text: "Para niños, familia, cocina, móvil y cuidado personal", picture: gift });
