import { defineConfig, devices } from "@playwright/test";

import { examplesServer } from "./scripts/local-servers";

export default defineConfig({
  expect: {
    timeout: 10_000,
  },
  testDir: ".",
  testMatch: "examples/src/**/*.e2e.spec.ts",
  use: {
    baseURL: examplesServer.url,
    trace: "on-first-retry",
  },
  webServer: {
    command: `bunx vite --host ${examplesServer.host} --port ${examplesServer.port} --strictPort`,
    reuseExistingServer: false,
    timeout: 120_000,
    url: examplesServer.url,
  },
  projects: [
    {
      name: "desktop-chromium",
      testMatch: "examples/src/**/*.e2e.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile-chromium",
      testMatch: "examples/src/**/*.e2e.spec.ts",
      use: { ...devices["Pixel 5"] },
    },
    {
      name: "desktop-firefox-smoke",
      testMatch: "examples/src/**/*.cross-browser.spec.ts",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "desktop-webkit-smoke",
      testMatch: "examples/src/**/*.cross-browser.spec.ts",
      use: { ...devices["Desktop Safari"] },
    },
  ],
});
