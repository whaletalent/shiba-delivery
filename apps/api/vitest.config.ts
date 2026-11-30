import { defineConfig } from "vitest/config";

// Every test file boots its own PGlite; parallel startup can exceed 5 s.
export default defineConfig({
  test: { testTimeout: 30_000, hookTimeout: 30_000 },
});
