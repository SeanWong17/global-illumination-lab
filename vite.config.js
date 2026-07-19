import { defineConfig } from "vite";

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? "/global-illumination-lab/" : "/",
  build: {
    // Three.js is the primary experience; keep the entry together and enforce this ceiling in CI.
    chunkSizeWarningLimit: 700,
  },
});
