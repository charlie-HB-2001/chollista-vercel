import { vi } from "vitest";

// cacheLife solo funciona dentro de Next.js.
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
