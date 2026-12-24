import { diagramPages } from "./examples/src/diagram-pages";
import { examplesServer } from "./scripts/local-servers";

import type { UserConfig } from "unlighthouse/config";

const scannedPaths = ["/", ...diagramPages.map((page) => `/${page.slug}/`)];

const config: UserConfig = {
  ci: {
    budget: 40,
    reporter: "jsonExpanded",
  },
  lighthouseOptions: {
    throttling: {
      cpuSlowdownMultiplier: 1,
      downloadThroughputKbps: 0,
      requestLatencyMs: 0,
      rttMs: 0,
      throughputKbps: 0,
      uploadThroughputKbps: 0,
    },
    throttlingMethod: "provided",
  },
  puppeteerOptions: {
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  },
  scanner: {
    device: "desktop",
    include: scannedPaths,
    samples: 1,
  },
  site: examplesServer.url,
  urls: scannedPaths,
};

export default config;
