import { expect, test } from "@playwright/test";

import { diagramPages } from "./diagram-pages";
import {
  collectBrowserErrors,
  expectA11yClean,
  expectNoBrowserErrors,
  expectNoInvalidSvgGeometry,
  expectNoVisibleTextOverflow,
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

test("examples index links to every diagram page", async ({ page }) => {
  const errors = collectBrowserErrors(page);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "diagrams", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "API documentation" })).toBeVisible();

  for (const diagramPage of diagramPages) {
    await expect(
      page.locator(`a[href="./${diagramPage.slug}/"]`, { hasText: diagramPage.label }),
    ).toBeVisible();
  }

  await expectA11yClean(page);
  await expectNoVisibleTextOverflow(page);
  expectNoBrowserErrors(errors);
});

test("example presentation preference persists through shared settings", async ({ page }) => {
  await page.goto("/architecture-diagram/");

  const toggle = page.getByTestId("show-api-shape-setting");
  const settingRow = toggle.locator("..");
  await expect(toggle).toBeChecked();
  await expect(settingRow).toHaveAttribute("data-settings-foundation", "ready", {
    timeout: 15_000,
  });
  await expect(page.getByRole("heading", { name: "Code of this example" })).toBeVisible();

  await toggle.uncheck();
  await expect(page.getByRole("heading", { name: "Code of this example" })).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = window.localStorage.getItem("diagrams.examples.settings.user.v2");
        if (!raw) return null;
        const snapshot = JSON.parse(raw) as {
          schema_version?: number;
          scope?: string;
          overrides?: Record<string, { value?: unknown }>;
        };
        return {
          schemaVersion: snapshot.schema_version,
          scope: snapshot.scope,
          showApiShape: snapshot.overrides?.["examples.show_api_shape"]?.value,
        };
      }),
    )
    .toEqual({ schemaVersion: 2, scope: "user", showApiShape: false });

  await page.reload();
  await expect(settingRow).toHaveAttribute("data-settings-foundation", "ready", {
    timeout: 15_000,
  });
  await expect(toggle).not.toBeChecked();
  await expect(page.getByRole("heading", { name: "Code of this example" })).toHaveCount(0);
});

test("architecture example pins and clears downstream impact", async ({ page }) => {
  await page.goto("/architecture-diagram/");

  const diagram = page.getByRole("group", { name: "Online shop architecture" });
  const orders = diagram.locator('[data-item-id="orders-arch"]');
  const database = diagram.locator('[data-item-id="db"]');
  const payments = diagram.locator('[data-item-id="payments"]');
  const gateway = diagram.locator('[data-item-id="gateway"]');

  await expect(orders).toHaveAttribute("data-highlight-state", "active");
  await expect(database).toHaveAttribute("data-highlight-state", "related");
  await expect(payments).toHaveAttribute("data-highlight-state", "related");
  await expect(gateway).toHaveAttribute("data-highlight-state", "dimmed");

  await diagram.getByRole("button", { name: "Orders DB" }).click();
  await expect(database).toHaveAttribute("data-highlight-state", "active");
  await expect(orders).toHaveAttribute("data-highlight-state", "dimmed");

  await page.getByTestId("architecture-clear-impact").click();
  await expect(
    page.getByTestId("architecture-diagram-example").getByText("No service pinned."),
  ).toBeVisible();
});

test("dependency impact selection persists only from semantic selection", async ({ page }) => {
  await page.goto("/dependency-graph/");

  const diagram = page.getByRole("group", { name: "Package dependency graph" });
  const status = page.getByTestId("dependency-impact-status");
  const diagramsNode = diagram.getByRole("button", { name: "Diagrams" });

  await diagramsNode.hover();
  await expect(status).toHaveText("Select a package to see what depends on it.");

  await diagramsNode.click();
  await expect(status).toHaveText("Pinned: Diagrams");

  await page.getByTestId("dependency-clear-impact").click();
  await expect(status).toHaveText("Select a package to see what depends on it.");
});

test("decision tree branch selection traces its reasoning path", async ({ page }) => {
  await page.goto("/decision-tree/");

  const diagram = page.getByRole("group", { name: "Release decision tree" });
  const clearRoute = page.getByTestId("decision-clear-route");
  await diagram.getByText("Tests", { exact: true }).click();
  await clearRoute.hover();
  await clearRoute.focus();

  await expect(page.getByTestId("decision-trail-status")).toHaveText(
    "Route ends at: Fix failing tests",
  );
  await expect(diagram.locator('[data-item-id="fix-tests"]')).toHaveAttribute(
    "data-highlight-state",
    "active",
  );
  await expect(diagram.locator('[data-item-id="blocker-type"]')).toHaveAttribute(
    "data-highlight-state",
    "related",
  );
  await expect(diagram.locator('[data-item-id="release-ready"]')).toHaveAttribute(
    "data-highlight-state",
    "related",
  );

  await clearRoute.click();
  await expect(page.getByTestId("decision-trail-status")).toHaveText("No route selected.");
});

test("sequence playback advances the active trace message", async ({ page }) => {
  await page.goto("/sequence-diagram/");

  const diagram = page.getByRole("group", { name: "Checkout sequence diagram" });
  const request = diagram.locator('[data-message-id="request"]');
  const command = diagram.locator('[data-message-id="command"]');

  await expect(request).toHaveAttribute("data-highlight-state", "active");
  await expect(page.getByTestId("sequence-playback-status")).toHaveText(
    "Step 1 of 6: POST /orders",
  );

  await page.getByTestId("sequence-next-step").click();
  await expect(command).toHaveAttribute("data-highlight-state", "active");
  await expect(request).toHaveAttribute("data-highlight-state", "dimmed");
  await expect(page.getByTestId("sequence-playback-status")).toHaveText(
    "Step 2 of 6: Create order",
  );
});

test("a phone swipe scrolls the frame, and a zoomed diagram follows the finger", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "needs a touch screen");
  await page.goto("/swimlane-diagram/");

  await expect(page.getByText("Scroll sideways inside the frame")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const svg = page.locator("[data-slot='swimlane-diagram-svg']");
  const swipe = async () => {
    const box = (await svg.boundingBox())!;
    const client = await page.context().newCDPSession(page);
    const y = box.y + 200;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 300, y }],
    });
    for (const x of [260, 220, 180, 140, 100]) {
      await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    }
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };

  const fitted = await svg.getAttribute("viewBox");
  await swipe();
  await expect
    .poll(() => svg.evaluate((element) => element.parentElement!.scrollLeft))
    .toBeGreaterThan(50);
  await expect(svg).toHaveAttribute("viewBox", fitted!);

  await page.getByRole("button", { name: "Zoom in" }).click();
  const zoomed = await svg.getAttribute("viewBox");
  await swipe();
  await expect(svg).not.toHaveAttribute("viewBox", zoomed!);
});

for (const diagramPage of diagramPages) {
  test(`${diagramPage.slug} page renders its diagram`, async ({ page }) => {
    const errors = collectBrowserErrors(page);
    const expectation = diagramExpectations[diagramPage.slug];

    await page.goto(`/${diagramPage.slug}/`);
    await expect(page.getByRole("heading", { name: diagramPage.title })).toBeVisible();
    await expect(page.getByRole("link", { name: "All diagrams" })).toBeVisible();

    if ("name" in expectation) {
      await expect(page.getByRole(expectation.role, { name: expectation.name })).toBeVisible();
    } else {
      await expect(
        page.getByTestId("process-map-example").locator("[data-slot='process-map-track']"),
      ).toBeVisible();
    }

    if (diagramPage.slug === "architecture-diagram") {
      await expect(page.locator('[data-diagram-engine="wasm"]')).toBeVisible();
    }

    await expectA11yClean(page);
    await expectNoInvalidSvgGeometry(page);
    await expectNoVisibleTextOverflow(page);
    expectNoBrowserErrors(errors);
  });
}
