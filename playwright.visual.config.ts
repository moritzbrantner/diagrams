import { defineConfig, devices } from "@playwright/test";

import { storybookServer } from "./scripts/local-servers";

export default defineConfig({
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
    },
  },
  outputDir: "test-results/visual",
  snapshotPathTemplate: "src/components/__screenshots__/{testFileName}/{projectName}/{arg}{ext}",
  testDir: ".",
  testMatch: "src/**/*.visual.spec.ts",
  use: {
    baseURL: storybookServer.url,
    trace: "on-first-retry",
  },
  webServer: {
    command: `bunx storybook dev --host ${storybookServer.host} --port ${storybookServer.port} --ci`,
    reuseExistingServer: false,
    timeout: 120_000,
    url: storybookServer.url,
  },
  projects: [
    {
      name: "desktop-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { height: 1000, width: 1440 },
      },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 5"] },
    },
  ],
});
