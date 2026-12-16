import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Live provider checks. Never part of CI: these spend the real daily request
 * budget, so they run by hand with a key in the environment.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["scripts/**/*.live.ts"],
    testTimeout: 30_000,
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
