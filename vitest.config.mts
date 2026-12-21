import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  // Sin etiqueta por defecto: las pruebas que la necesitan la definen.
  test: { setupFiles: ["tests/setup.ts"], include: ["tests/**/*.test.{ts,tsx}"], env: { NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG: "" } },
});
