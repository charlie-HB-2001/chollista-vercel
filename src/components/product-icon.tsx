import {
  Baby, BatteryCharging, Bot, Brush, BrushCleaning, CakeSlice, CarBattery, Carrot, Cctv, Citrus, Coffee, CupSoda, Dices, Droplet, Droplets,
  Feather, Headphones, Heater, Paintbrush, Palette, PawPrint, Pipette, Plug, Projector, Refrigerator, Scissors, Shirt, Slice, Smartphone,
  Smile, Snowflake, Sparkle, Toilet, Toothbrush, Tv, Utensils, UtensilsCrossed, WashingMachine, Waves, Wind,
} from "lucide-react";
import type { CategoryId } from "@/lib/types";
import { CategoryIcon } from "./category-icon";

/** Icono orientativo del tipo de producto. No sustituye a la foto ni representa el modelo exacto. */
const icons: Record<string, typeof Tv> = {
  "p-fire-tv-stick-hd": Tv,
  "p-soundcore-p31i": Headphones,
  "p-tapo-c200": Cctv,
  "p-anker-nano-ii-65w": Plug,
  "p-anker-zolo-20000": BatteryCharging,
  "p-cellularline-soporte-coche": Smartphone,
  "p-arrancador-baterias": CarBattery,
  "p-rekion-proyector": Projector,
  "p-syntecno-aspiradora": Wind,
  "p-piarhlie-aspiradora-mano": Wind,
  "p-lefant-m1": Bot,
  "p-calefactor-ceramico": Heater,
  "p-cecotec-readywarm-1500": Heater,
  "p-aidea-microfibra": BrushCleaning,
  "p-pronto-plumero": Feather,
  "p-cepillos-juntas": Brush,
  "p-arcos-mondadores": Slice,
  "p-arcos-chuleteros": Utensils,
  "p-innovagoods-descongelacion": Snowflake,
  "p-tatay-porta-embutidos": Refrigerator,
  "p-joseph-joseph-mandolina": Carrot,
  "p-chillys-switch": CupSoda,
  "p-ninja-luxe-pro": Coffee,
  "p-medicube-jelly-cream": Droplet,
  "p-medicube-capsule-cream": Citrus,
  "p-loreal-revitalift-filler": Pipette,
  "p-biodance-vita-c": Smile,
  "p-neutrogena-hydro-boost": Droplets,
  "p-maybelline-vinyl-ink": Paintbrush,
  "p-philips-oneblade-360": Scissors,
  "p-braun-series-5-recortadora": Scissors,
  "p-braun-mini-depiladora": Sparkle,
  "p-oralb-io9": Toothbrush,
  "p-zealza-irrigador": Waves,
  "p-colon-gel-134": WashingMachine,
  "p-ariel-pods-4": Shirt,
  "p-finish-infinity-shine-100": UtensilsCrossed,
  "p-nicky-ultrasoft": Toilet,
  "p-foxy-seda-30": Toilet,
  "p-dodot-pure-aqua-1152": Baby,
  "p-playdoh-24": Palette,
  "p-cookeez-pancake": CakeSlice,
  "p-quickstop-family": Dices,
  "p-little-live-pets-mango": PawPrint,
  "p-mizon-crema-colageno": Droplet,
};

/** Los productos sin icono propio usan el de su categoría. */
export function ProductIcon({ productId, categoryId, size = 24, strokeWidth = 1.5, className }: { productId: string; categoryId: CategoryId; size?: number; strokeWidth?: number; className?: string }) {
  const Icon = icons[productId];
  return Icon ? <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden /> : <CategoryIcon id={categoryId} size={size} strokeWidth={strokeWidth} className={className} />;
}
