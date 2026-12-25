import { defineConfig, devices } from "@playwright/test";

import { storybookServer } from "./scripts/local-servers";

export default defineConfig({
  expect: {
    timeout: 10_000,
  },
  outputDir: "test-results/storybook",
  testDir: ".",
  testMatch: "src/**/*.storybook.spec.ts",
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
      name: "storybook-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { height: 1000, width: 1440 },
      },
    },
  ],
});
