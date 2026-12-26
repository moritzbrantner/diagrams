#!/usr/bin/env node
/* global document, Image -- used in functions that run in the page */

// Draws the gallery previews and the link preview image from the example pages.
// Run `bun run previews` after changing an example or the look of a diagram.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import { createServer } from "vite";

import { diagramPages } from "../examples/src/diagram-pages.ts";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(rootDir, "examples/public");
const previewDir = path.join(publicDir, "previews");
const linkPreviewSlugs = [
  "architecture-diagram",
  "gantt-chart",
  "mind-map",
  "swimlane-diagram",
  "decision-tree",
  "state-machine-diagram",
];

mkdirSync(previewDir, { recursive: true });

const server = await createServer({
  root: path.join(rootDir, "examples"),
  configFile: path.join(rootDir, "vite.config.ts"),
});
await server.listen();
const site = server.resolvedUrls.local[0];
const browser = await chromium.launch();

try {
  const previews = new Map();

  for (const colorScheme of ["light", "dark"]) {
    const context = await browser.newContext({
      colorScheme,
      viewport: { width: 1440, height: 1200 },
    });

    for (const { slug } of diagramPages) {
      const page = await context.newPage();
      await page.goto(`${site}${slug}/`, { waitUntil: "networkidle" });
      const png = await captureDiagram(page);
      const image = await fitImage(page, png, 800, 500);
      const suffix = colorScheme === "dark" ? "-dark" : "";
      writeFileSync(path.join(previewDir, `${slug}${suffix}.webp`), image);
      if (colorScheme === "light") {
        previews.set(slug, image.toString("base64"));
      }
      await page.close();
    }

    await context.close();
  }

  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<style>
    body { margin: 0; padding: 48px; box-sizing: border-box; height: 630px; background: #f7fbff; color: #0c1720; font-family: sans-serif; }
    h1 { margin: 0; font-size: 60px; } p { margin: 8px 0 28px; font-size: 28px; }
    div { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    img { width: 100%; height: 190px; object-fit: contain; background: #fff; border: 1px solid #b9c7d3; border-radius: 8px; box-sizing: border-box; }
  </style><h1>diagrams</h1><p>React components that draw diagrams from plain data</p><div>${linkPreviewSlugs
    .map((slug) => `<img src="data:image/webp;base64,${previews.get(slug)}">`)
    .join("")}</div>`);
  await page.screenshot({ path: path.join(publicDir, "preview.png") });
} finally {
  await browser.close();
  await server.close();
}

/** Screenshots only the drawing: no zoom buttons, no empty margin, no focus ring. */
async function captureDiagram(page) {
  await page.addStyleTag({
    content: `[data-slot="diagram-canvas-interaction-overlay"], [data-slot="diagram-zoom-controls"] { display: none !important; }`,
  });
  await page.evaluate(() => {
    const example = document.querySelector("[data-testid$='-example']");
    const svg = example.querySelector("svg[data-slot$='-svg']");
    const target =
      svg ??
      example.querySelector(
        "[data-slot='org-chart-roots'], [data-slot='process-map-track'], [role='grid']",
      );
    target.id = "preview-target";
    if (svg) {
      const [, , width, height] = svg.getAttribute("viewBox").split(" ");
      Object.assign(svg.style, {
        width: `${width}px`,
        height: `${height}px`,
        minWidth: "0",
        minHeight: "0",
      });
    } else {
      target.style.width = "max-content";
    }
  });

  return page.locator("#preview-target").screenshot();
}

/** Scales a screenshot into a transparent WebP of a fixed size. */
async function fitImage(page, png, width, height) {
  const base64 = await page.evaluate(
    async ({ source, width, height }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${source}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const scale = Math.min((width - 32) / image.width, (height - 32) / image.height, 1);
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(
        image,
        (width - image.width * scale) / 2,
        (height - image.height * scale) / 2,
        image.width * scale,
        image.height * scale,
      );
      return canvas.toDataURL("image/webp", 0.85).split(",")[1];
    },
    { source: png.toString("base64"), width, height },
  );

  return Buffer.from(base64, "base64");
}
