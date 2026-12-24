import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  // Sin etiqueta ni Supabase, aunque Vercel los tenga: las pruebas que los necesitan los definen.
  test: { setupFiles: ["tests/setup.ts"], include: ["tests/**/*.test.{ts,tsx}"], env: { NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG: "", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" } },
});
