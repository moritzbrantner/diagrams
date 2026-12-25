import path from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

import { diagramPages } from "./examples/src/diagram-pages";
import { siteHtml } from "./examples/src/site-html";
import { getPackageAliases } from "./scripts/package-aliases";

const rootDir = fileURLToPath(new URL("./", import.meta.url));

function getExampleInputs(rootDir: string): Record<string, string> {
  const inputs: Record<string, string> = {
    index: path.resolve(rootDir, "examples/index.html"),
  };

  for (const page of diagramPages) {
    inputs[page.slug] = path.resolve(rootDir, `examples/${page.slug}/index.html`);
  }

  return inputs;
}

export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  build: {
    rollupOptions: {
      input: getExampleInputs(rootDir),
    },
  },
  plugins: [siteHtml(), tailwindcss()],
  root: path.resolve(rootDir, "examples"),
  resolve: {
    alias: getPackageAliases(rootDir),
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
});
