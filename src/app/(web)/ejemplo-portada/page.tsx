import type { Metadata } from "next";
import { HeroExample } from "./example";

export const metadata: Metadata = { title: "Ejemplo de la portada", robots: { index: false, follow: false } };

export default function ExamplePage() {
  return <HeroExample />;
}
