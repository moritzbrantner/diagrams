import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { TimelineDiagram } from "./timeline-diagram";

describe("TimelineDiagram", () => {
  test("TimelineDiagram filters visible ranges, groups items, and isolates action clicks", () => {
    const onItemActionSelect = vi.fn();
    const onItemSelect = vi.fn();
    const onActionSelect = vi.fn();

    const { container } = render(
      <TimelineDiagram
        items={[
          { id: "alpha", date: "2026-01-15", label: "Alpha" },
          { id: "beta", date: "2026-04-15", label: "Beta", meta: "Public" },
        ]}
        visibleRange={{ startDate: "2026-04-01", endDate: "2026-04-30" }}
        groupBy="month"
        itemActions={[{ id: "inspect", label: "Inspect item", onSelect: onActionSelect }]}
        onItemActionSelect={onItemActionSelect}
        onItemSelect={onItemSelect}
      />,
    );

    expect(screen.queryByText("Alpha")).toBeNull();
    expect(screen.getByText("Beta")).toBeTruthy();
    expect(screen.getByText("Public")).toBeTruthy();
    expect(
      container.querySelector('[data-slot="timeline-diagram-marker"]')?.getAttribute("data-group"),
    ).toBe("Apr 2026");

    fireEvent.click(screen.getByRole("button", { name: "Inspect item" }));
    expect(onActionSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "beta" }));
    expect(onItemActionSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "inspect" }),
      expect.objectContaining({ id: "beta" }),
    );
    expect(onItemSelect).not.toHaveBeenCalled();
  });
});
