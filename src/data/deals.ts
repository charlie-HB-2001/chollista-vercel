import type { DealPublication } from "@/lib/types";
import { pricingForDeal } from "./prices";

/**
 * Publicaciones de la sección Chollos.
 *
 * Fuente inicial: documento «Chollos.docx» (mensajes del 14 y 20 de diciembre de 2026).
 * Los precios están en prices.json. Precios y valoraciones son los que figuran en ese
 * documento: NO están verificados con Amazon (`source: "source_document"`, `verifiedAt: null`).
 * La interfaz los presenta como precio de referencia pendiente de actualización.
 */
export const deals: DealPublication[] = [
  {
    id: "deal-2026-12-14-tapo-c200",
    productId: "p-tapo-c200",
    categoryId: "tecnologia",
    headline: "Cámara de vigilancia Tapo C200",
    summary:
      "Para vigilar la casa, echar un ojo a las mascotas o controlar una habitación desde el móvil.",
    highlights: [
      "Full HD 1080p y giro de 360°",
      "Visión nocturna",
      "Detección de movimiento, personas y llanto de bebé",
      "Control desde el móvil",
    ],
    pricing: pricingForDeal("deal-2026-12-14-tapo-c200"),
    rating: { value: 4.6, count: 152389, source: "source_document", observedAt: "2026-12-14T07:59:00+01:00", verifiedAt: null },
    publishedAt: "2026-12-14T07:59:00+01:00",
    validUntil: null,
    status: "published",
    sourceReference: "Chollos.docx · mensaje 14/12/2026 07:59",
  },
  {
    id: "deal-2026-12-14-little-live-pets-mango",
    productId: "p-little-live-pets-mango",
    categoryId: "ninos-familia",
    headline: "Little Live Pets — Monito interactivo Mango",
    summary:
      "Un regalo divertido para los peques. Conviene revisar la edad recomendada antes de comprarlo.",
    highlights: [
      "Más de 50 sonidos",
      "Boca móvil que simula que come",
      "Se chupa el dedo",
      "Se cuelga de manos y pies",
    ],
    pricing: pricingForDeal("deal-2026-12-14-little-live-pets-mango"),
    rating: { value: 4.6, count: 3399, source: "source_document", observedAt: "2026-12-14T10:48:00+01:00", verifiedAt: null },
    publishedAt: "2026-12-14T10:48:00+01:00",
    validUntil: null,
    status: "published",
    sourceReference: "Chollos.docx · mensaje 14/12/2026 10:48",
  },
  {
    id: "deal-2026-12-20-mizon-colageno",
    productId: "p-mizon-crema-colageno",
    categoryId: "belleza",
    headline: "Crema facial coreana MIZON con colágeno",
    summary: "Una crema hidratante facial de cosmética coreana a buen precio.",
    highlights: [
      "Hidratación intensiva",
      "75 % de extracto de colágeno marino",
      "Cosmética coreana",
      "Formato de 75 ml",
    ],
    pricing: pricingForDeal("deal-2026-12-20-mizon-colageno"),
    rating: { value: 4.3, count: 3436, source: "source_document", observedAt: "2026-12-20T16:34:00+01:00", verifiedAt: null },
    publishedAt: "2026-12-20T16:34:00+01:00",
    validUntil: null,
    status: "published",
    sourceReference: "Chollos.docx · mensaje 20/12/2026 16:34",
  },
];
