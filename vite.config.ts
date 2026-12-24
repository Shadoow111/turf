import { defineConfig } from "vitest/config";

export default defineConfig({ base: "/turf/", test: { include: ["tests/*.test.ts"] },
  build: { target: "es2022" } });
