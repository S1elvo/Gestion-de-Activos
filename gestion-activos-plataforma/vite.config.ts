import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { writeFileSync, mkdirSync } from "node:fs";
export default defineConfig({
  plugins: [react(), { name:"github-pages-nojekyll", closeBundle(){ mkdirSync("docs",{recursive:true}); writeFileSync("docs/.nojekyll",""); } }],
  base: "./",
  build: { outDir: "docs", emptyOutDir: true }
});