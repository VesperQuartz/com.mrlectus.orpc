import { defineConfig } from "vite-plus/pack";

export default defineConfig({
  entry: ["src/**", "!src/**/*.test.ts", "!src/example/**"],
  // watch: true,
  exports: true,
  dts: true,
});
