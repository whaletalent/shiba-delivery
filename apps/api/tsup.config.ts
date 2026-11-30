import { defineConfig } from "tsup";

// tsup 9 has no `--noExternal` CLI flag; bundle the TS-source workspace package here.
export default defineConfig({
  noExternal: ["@shiba/shared"],
});
