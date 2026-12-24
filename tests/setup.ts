import { vi } from "vitest";

// Solo funcionan dentro de Next.js.
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
