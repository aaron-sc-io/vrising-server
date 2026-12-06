import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

// Relative base so the build works from any static host path (GitHub Pages project site, a file share, ...).
const config = defineConfig({
  base: "./",
  plugins: [react()],
  test: { environment: "jsdom" },
})

// biome-ignore lint/style/noDefaultExport: Vite loads the config through its default export.
export default config
