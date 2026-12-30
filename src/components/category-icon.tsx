import { BadgePercent, Bookmark, CookingPot, Cpu, Droplets, House, Package, Puzzle, Shirt, ShoppingBasket, Sofa, Sparkles, Star, Utensils } from "lucide-react";
import type { GroupId } from "@/data/category-groups";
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
