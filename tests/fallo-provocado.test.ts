import { expect, test } from "vitest";

// Fallo a propósito: demuestra que Vercel y GitHub rechazan el cambio. Esta rama no se publica nunca.
test("fallo provocado del paso 12", () => {
  expect("publicable").toBe("bloqueado");
});
