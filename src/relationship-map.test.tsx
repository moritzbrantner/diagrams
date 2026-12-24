import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { RelationshipMap } from "./relationship-map";

import type { ComponentProps } from "react";

describe("RelationshipMap", () => {
  test("renders nodes, direction markers, manual points, and empty state", () => {
    const relationshipNodes = [
      { id: "product", label: "Product", x: 0, y: 0 },
      { id: "sales", label: "Sales", x: 280, y: 0 },
      { id: "support", label: "Support", x: 280, y: 160 },
    ];
    const { container, rerender } = render(
      <RelationshipMap
        ariaLabel="Stakeholder map"
        nodes={relationshipNodes}
        edges={[
          { id: "valid", source: "product", target: "sales", label: "aligns" },
          { id: "invalid", source: "missing", target: "sales" },
        ]}
      />,
    );

    expect(screen.getByRole("img", { name: "Stakeholder map" })).toBeTruthy();
    expect(screen.getByText("Product")).toBeTruthy();
    expect(container.querySelectorAll('[data-slot="relationship-map-edge"]')).toHaveLength(1);

    rerender(
      <RelationshipMap
        nodes={relationshipNodes}
        edges={[
          {
            id: "both",
            source: "product",
            target: "support",
            direction: "both",
            points: [
              { x: 100, y: 100 },
              { x: 180, y: 140 },
              { x: 280, y: 200 },
            ],
          },
        ]}
      />,
    );
    const path = container.querySelector('[data-slot="relationship-map-edge"] path');

    expect(path?.getAttribute("marker-start")).toContain("url(");
    expect(path?.getAttribute("marker-end")).toContain("url(");
    expect(path?.getAttribute("d")).toContain("M 100 100 L 180 140 L 280 200");

    rerender(<RelationshipMap nodes={[]} emptyMessage="No dependencies" />);
    expect(screen.getByText("No dependencies")).toBeTruthy();
  });

  test("opens canvas settings from the context menu and toggles labels", () => {
    const { container } = render(
      <RelationshipMap
        ariaLabel="Label settings map"
        nodes={[
          { id: "product", label: "Product", x: 0, y: 0 },
          { id: "sales", label: "Sales", x: 280, y: 0 },
          { id: "support", label: "Support", x: 560, y: 0 },
        ]}
        edges={[{ id: "briefs", source: "product", target: "sales", label: "briefs" }]}
      />,
    );
    const svg = screen.getByRole("img", { name: "Label settings map" });

    expect(svg.getAttribute("data-show-labels")).toBe("true");

    fireEvent.contextMenu(svg, { clientX: 24, clientY: 32 });
    expect(screen.getByRole("menu", { name: "Diagram settings" })).toBeTruthy();

    const labelsToggle = screen.getByRole("menuitemcheckbox", { name: /labels/i });
    expect(labelsToggle.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(labelsToggle);
    expect(svg.getAttribute("data-show-labels")).toBe("false");
    expect(labelsToggle.getAttribute("aria-checked")).toBe("false");
    expect(container.querySelector('[data-diagram-label="true"]')).toBeTruthy();
    const product = container.querySelector<SVGGElement>(
      '[data-slot="relationship-map-node-interaction"][data-node-id="product"]',
    );
    const sales = container.querySelector<SVGGElement>(
      '[data-slot="relationship-map-node-interaction"][data-node-id="sales"]',
    );
    const support = container.querySelector<SVGGElement>(
      '[data-slot="relationship-map-node-interaction"][data-node-id="support"]',
    );
    const edge = container.querySelector<SVGGElement>('[data-diagram-edge="true"]');

    if (!product || !sales || !support || !edge) {
      throw new Error("Expected relationship map edge hover targets");
    }

    fireEvent.pointerEnter(edge);
    expect(edge.getAttribute("data-highlight-state")).toBe("active");
    expect(product.getAttribute("data-highlight-state")).toBe("related");
    expect(sales.getAttribute("data-highlight-state")).toBe("related");
    expect(support.getAttribute("data-highlight-state")).toBe("dimmed");
    expect(svg.getAttribute("class")).toContain("hover");
  });

  test("enables viewport zoom and scrollable canvas sizing by default", () => {
    const { container } = render(
      <RelationshipMap
        ariaLabel="Default zoom map"
        nodes={[
          { id: "start", label: "Start", x: 0, y: 0 },
          { id: "far", label: "Far away", x: 1800, y: 900 },
        ]}
        edges={[{ id: "start-far", source: "start", target: "far" }]}
      />,
    );
    const svg = screen.getByRole("img", { name: "Default zoom map" });
    const initialViewBox = svg.getAttribute("viewBox");
    const scrollArea = container.querySelector<HTMLElement>(
      '[data-slot="relationship-map-scroll-area"]',
    );

    expect(screen.getByRole("button", { name: "Zoom in" })).toBeTruthy();
    expect(scrollArea?.className).toContain("overflow-auto");
    expect(svg.getAttribute("style")).toContain("width: max(100%,");
    expect(svg.getAttribute("style")).toContain("height:");

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(svg.getAttribute("viewBox")).not.toBe(initialViewBox);
  });

  test("supports wheel scrolling, shifted horizontal scrolling, and ctrl wheel zoom", () => {
    const { container } = render(
      <RelationshipMap
        ariaLabel="Wheel interaction map"
        nodes={[
          { id: "start", label: "Start", x: 0, y: 0 },
          { id: "far", label: "Far away", x: 1800, y: 900 },
        ]}
        edges={[{ id: "start-far", source: "start", target: "far" }]}
      />,
    );
    const svg = screen.getByRole("img", { name: "Wheel interaction map" });
    const scrollArea = container.querySelector<HTMLElement>(
      '[data-slot="relationship-map-scroll-area"]',
    );

    if (!scrollArea) {
      throw new Error("Expected relationship map scroll area");
    }

    Object.defineProperties(scrollArea, {
      clientHeight: { configurable: true, value: 300 },
      clientWidth: { configurable: true, value: 400 },
      scrollHeight: { configurable: true, value: 800 },
      scrollWidth: { configurable: true, value: 1000 },
    });

    const verticalWheel = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      deltaY: 120,
    });
    const preventVerticalDefault = vi.spyOn(verticalWheel, "preventDefault");
    fireEvent(svg, verticalWheel);
    expect(scrollArea.scrollTop).toBe(120);
    expect(preventVerticalDefault).toHaveBeenCalled();

    const horizontalWheel = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      deltaY: 80,
      shiftKey: true,
    });
    const preventHorizontalDefault = vi.spyOn(horizontalWheel, "preventDefault");
    fireEvent(svg, horizontalWheel);
    expect(scrollArea.scrollLeft).toBe(80);
    expect(preventHorizontalDefault).toHaveBeenCalled();

    scrollArea.scrollTop = 500;
    const verticalEdgeWheel = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      deltaY: 40,
    });
    const preventVerticalEdgeDefault = vi.spyOn(verticalEdgeWheel, "preventDefault");
    fireEvent(svg, verticalEdgeWheel);
    expect(scrollArea.scrollTop).toBe(500);
    expect(preventVerticalEdgeDefault).not.toHaveBeenCalled();

    scrollArea.scrollLeft = 600;
    const horizontalEdgeWheel = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      deltaY: 40,
      shiftKey: true,
    });
    const preventHorizontalEdgeDefault = vi.spyOn(horizontalEdgeWheel, "preventDefault");
    fireEvent(svg, horizontalEdgeWheel);
    expect(scrollArea.scrollLeft).toBe(600);
    expect(preventHorizontalEdgeDefault).not.toHaveBeenCalled();

    const initialViewBox = svg.getAttribute("viewBox");
    const zoomWheel = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      clientX: 100,
      clientY: 100,
      ctrlKey: true,
      deltaY: -100,
    });
    const preventZoomDefault = vi.spyOn(zoomWheel, "preventDefault");
    fireEvent(svg, zoomWheel);
    expect(preventZoomDefault).toHaveBeenCalled();
    expect(svg.getAttribute("viewBox")).not.toBe(initialViewBox);
  });

  test("resets the viewport fallback when viewport control is released", () => {
    const props = {
      ariaLabel: "Released viewport map",
      interactiveFeatures: true,
      defaultViewport: { x: -50, y: -50, width: 500, height: 300 },
      nodes: [
        { id: "product", label: "Product", x: 0, y: 0 },
        { id: "sales", label: "Sales", x: 260, y: 0 },
      ],
      edges: [{ id: "briefs", source: "product", target: "sales", label: "briefs" }],
    } satisfies ComponentProps<typeof RelationshipMap>;
    const { rerender } = render(<RelationshipMap {...props} />);
    const svg = screen.getByRole("img", { name: "Released viewport map" });

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    const pannedViewBox = svg.getAttribute("viewBox");
    expect(pannedViewBox).not.toBe("-50 -50 500 300");

    rerender(<RelationshipMap {...props} viewport={{ x: 0, y: 0, width: 400, height: 200 }} />);
    expect(svg.getAttribute("viewBox")).toBe("0 0 400 200");

    rerender(<RelationshipMap {...props} />);
    expect(svg.getAttribute("viewBox")).toBe("-50 -50 500 300");
  });

  test("supports interactive viewport controls, highlighting, search, and edge inspection", async () => {
    const onViewportChange = vi.fn();
    const { container } = render(
      <RelationshipMap
        ariaLabel="Interactive canvas map"
        interactiveFeatures={true}
        defaultViewport={{ x: -50, y: -50, width: 500, height: 300 }}
        onViewportChange={onViewportChange}
        nodes={[
          { id: "product", label: "Product", x: 0, y: 0 },
          { id: "sales", label: "Sales", x: 260, y: 0 },
          { id: "support", label: "Support", x: 520, y: 0 },
        ]}
        edges={[{ id: "briefs", source: "product", target: "sales", label: "briefs" }]}
        renderEdgeInspector={(context) => <div>Edge {context.edgeId}</div>}
      />,
    );
    const svg = screen.getByRole("img", { name: "Interactive canvas map" });
    const initialViewBox = svg.getAttribute("viewBox");

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(svg.getAttribute("viewBox")).not.toBe(initialViewBox);
    expect(onViewportChange).toHaveBeenCalledWith(expect.any(Object), "zoom");

    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(svg.getAttribute("viewBox")).toBe("-50 -50 500 300");
    expect(onViewportChange).toHaveBeenCalledWith(expect.any(Object), "reset");

    const product = container.querySelector<SVGGElement>(
      '[data-slot="relationship-map-node-interaction"][data-node-id="product"]',
    );
    const sales = container.querySelector<SVGGElement>(
      '[data-slot="relationship-map-node-interaction"][data-node-id="sales"]',
    );
    const support = container.querySelector<SVGGElement>(
      '[data-slot="relationship-map-node-interaction"][data-node-id="support"]',
    );
    const edge = container.querySelector<SVGGElement>('[data-slot="relationship-map-edge"]');

    if (!product || !sales || !support || !edge) {
      throw new Error("Expected relationship map interaction targets");
    }

    fireEvent.pointerEnter(product);
    expect(product.getAttribute("data-highlight-state")).toBe("active");
    expect(sales.getAttribute("data-highlight-state")).toBe("related");
    expect(support.getAttribute("data-highlight-state")).toBe("dimmed");
    expect(edge.getAttribute("data-highlight-state")).toBe("related");

    fireEvent.pointerLeave(product);
    fireEvent.pointerEnter(edge);
    expect(edge.getAttribute("data-highlight-state")).toBe("active");
    expect(product.getAttribute("data-highlight-state")).toBe("related");
    expect(sales.getAttribute("data-highlight-state")).toBe("related");
    expect(support.getAttribute("data-highlight-state")).toBe("dimmed");

    fireEvent.click(screen.getByRole("button", { name: "Search diagram" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Search diagram" }), {
      target: { value: "briefs" },
    });

    await screen.findByText("1 / 1");
    await screen.findByText("Edge briefs");
  });

  test("supports node selection, actions, disabled nodes, waypoints, and group collapse", () => {
    const onNodeSelect = vi.fn();
    const onNodeActionSelect = vi.fn();
    const relationshipNodes = [
      { id: "product", label: "Product", groupId: "team", group: "Team", x: 0, y: 0 },
      { id: "sales", label: "Sales", groupId: "team", group: "Team", x: 260, y: 0 },
      { id: "support", label: "Support", x: 520, y: 0 },
    ];
    const { container, rerender } = render(
      <RelationshipMap
        ariaLabel="Interactive stakeholder map"
        nodes={relationshipNodes}
        edges={[
          {
            id: "waypoint",
            source: "product",
            target: "support",
            waypoints: [{ x: 260, y: 160 }],
          },
        ]}
        selectedNodeId="product"
        onNodeSelect={onNodeSelect}
        getNodeDisabled={(node) => node.id === "sales"}
        nodeActions={[{ id: "inspect", label: "Inspect" }]}
        onNodeActionSelect={onNodeActionSelect}
      />,
    );

    expect(screen.getByRole("group", { name: "Interactive stakeholder map" })).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Inspect" })[0]);
    expect(onNodeActionSelect).toHaveBeenCalled();
    expect(onNodeSelect).not.toHaveBeenCalled();
    expect(
      container
        .querySelector('[data-node-id="sales"]')
        ?.closest("g")
        ?.getAttribute("data-disabled"),
    ).toBe("true");
    expect(
      container.querySelector('[data-slot="relationship-map-edge"] path')?.getAttribute("d"),
    ).toContain("260 160");

    rerender(
      <RelationshipMap
        nodes={relationshipNodes}
        edges={[{ id: "remap", source: "product", target: "support" }]}
        collapsedGroupIds={["team"]}
        onCollapsedGroupIdsChange={vi.fn()}
      />,
    );
    expect(screen.queryByText("Product")).toBeNull();
    expect(screen.getByText("Team")).toBeTruthy();
  });
});
