import { expect, test } from "@playwright/test";

import { diagramPages } from "./diagram-pages";
import {
  collectBrowserErrors,
  expectNoBrowserErrors,
  expectNoInvalidSvgGeometry,
} from "./testing/playwright";

const diagramExpectations = {
  "architecture-diagram": { role: "group", name: "Online shop architecture" },
  "decision-tree": { role: "group", name: "Release decision tree" },
  "dependency-graph": { role: "group", name: "Package dependency graph" },
  "entity-relationship-diagram": { role: "img", name: "Shop database tables" },
  "gantt-chart": { role: "img", name: "Website relaunch schedule" },
  "journey-map": { role: "grid", name: "Bike purchase journey" },
  "mind-map": { role: "group", name: "Summer trip mind map" },
  "org-chart": { role: "treeitem", name: /Festival lead/ },
  "process-map": { role: "list" },
  "relationship-map": { role: "group", name: "Park renewal relationship map" },
  "sequence-diagram": { role: "group", name: "Checkout sequence diagram" },
  "state-machine-diagram": { role: "group", name: "Article state machine diagram" },
  "swimlane-diagram": { role: "img", name: "Refund swimlane diagram" },
  "timeline-diagram": { role: "img", name: "Conference timeline" },
  "uml-diagram": { role: "img", name: "Order class diagram" },
} as const;

for (const diagramPage of diagramPages) {
  test(`${diagramPage.slug} renders in non-Chromium browsers`, async ({ page }) => {
    const errors = collectBrowserErrors(page);
    const expectation = diagramExpectations[diagramPage.slug];

    await page.goto(`/${diagramPage.slug}/`);
    await expect(page.getByRole("heading", { name: diagramPage.title })).toBeVisible();

    if ("name" in expectation) {
      await expect(page.getByRole(expectation.role, { name: expectation.name })).toBeVisible();
    } else {
      await expect(
        page.getByTestId("process-map-example").locator("[data-slot='process-map-track']"),
      ).toBeVisible();
    }

    await expectNoInvalidSvgGeometry(page);
    expectNoBrowserErrors(errors);
  });
}
