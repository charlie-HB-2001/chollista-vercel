import { BadgePercent, Bookmark, CookingPot, Cpu, Droplets, House, Package, Puzzle, Shirt, ShoppingBasket, Sofa, Sparkles, Star, Utensils } from "lucide-react";
import { groupOf, type GroupId } from "@/data/category-groups";
import type { CategoryId } from "@/lib/types";

type Icon = typeof Cpu;

const categoryIcons: Record<CategoryId, Icon> = {
  tecnologia: Cpu,
  "limpieza-hogar": Sofa,
  cocina: CookingPot,
  belleza: Sparkles,
  "cuidado-personal": Droplets,
  "basicos-casa": ShoppingBasket,
  "ninos-familia": Puzzle,
  alimentacion: Utensils,
  moda: Shirt,
  otros: Package,
};

export const groupIcons: Record<GroupId, Icon> = {
  tecnologia: Cpu,
  hogar: Sofa,
  cocina: CookingPot,
  belleza: Sparkles,
  "cuidado-personal": Droplets,
  "ninos-familia": Puzzle,
  alimentacion: Utensils,
  moda: Shirt,
};

/** Color del icono y su fondo. Nunca es la única pista: el nombre de la categoría va siempre al lado. */
export const groupTone: Record<GroupId, { text: string; soft: string }> = {
  tecnologia: { text: "text-tecnologia", soft: "bg-tecnologia-soft" },
  hogar: { text: "text-hogar", soft: "bg-hogar-soft" },
  cocina: { text: "text-cocina", soft: "bg-cocina-soft" },
  belleza: { text: "text-belleza", soft: "bg-belleza-soft" },
  "cuidado-personal": { text: "text-cuidado", soft: "bg-cuidado-soft" },
  "ninos-familia": { text: "text-familia", soft: "bg-familia-soft" },
  alimentacion: { text: "text-alimentacion", soft: "bg-alimentacion-soft" },
  moda: { text: "text-moda", soft: "bg-moda-soft" },
};

/** Clases de color para un producto. Las categorías sin grupo usan el acento. */
export function categoryTone(id: CategoryId) {
  const group = groupOf(id);
  return group ? groupTone[group] : { text: "text-accent-strong", soft: "bg-accent-soft" };
}

export const sectionIcons = { inicio: House, favoritos: Star, chollos: BadgePercent, guardados: Bookmark };

export function CategoryIcon({ id, size = 18, strokeWidth = 1.75, className }: { id: CategoryId; size?: number; strokeWidth?: number; className?: string }) {
  // Una categoría creada en el panel todavía no tiene icono propio.
  const I = categoryIcons[id] ?? Package;
  return <I size={size} strokeWidth={strokeWidth} className={className} aria-hidden />;
}

export function GroupIcon({ id, size = 18, strokeWidth = 1.75, className }: { id: GroupId; size?: number; strokeWidth?: number; className?: string }) {
  const I = groupIcons[id];
  return <I size={size} strokeWidth={strokeWidth} className={className} aria-hidden />;
}
