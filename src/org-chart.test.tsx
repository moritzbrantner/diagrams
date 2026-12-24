import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { OrgChart, insertOrgChartNode, removeOrgChartNode, updateOrgChartNode } from "./org-chart";

import type { ComponentProps } from "react";

const orgNodes = [
  {
    id: "vp",
    label: "VP Product",
    description: "Business owner",
    children: [
      { id: "design", label: "Design Lead" },
      {
        id: "eng",
        label: "Engineering Lead",
        children: [{ id: "qa", label: "QA Lead" }],
      },
    ],
  },
];

function getOrgChartNode(name: string) {
  const node = screen
    .getAllByRole("treeitem")
    .find((item) => item.querySelector('[data-slot="org-chart-node-label"]')?.textContent === name);

  if (!node) {
    throw new Error(`Could not find org chart node ${name}`);
  }

  return node;
}

describe("OrgChart", () => {
  test("renders recursive children, empty state, and custom nodes", () => {
    const { rerender } = render(<OrgChart nodes={orgNodes} />);

    expect(screen.getByText("VP Product")).toBeTruthy();
    expect(screen.getByText("QA Lead")).toBeTruthy();

    rerender(<OrgChart nodes={[]} emptyMessage="No team" />);
    expect(screen.getByText("No team")).toBeTruthy();

    rerender(<OrgChart nodes={orgNodes} renderNode={(node) => <strong>{node.id}</strong>} />);
    expect(screen.getByText("vp")).toBeTruthy();
  });

  test("supports branch expansion, node selection, and helpers", () => {
    const onNodeSelect = vi.fn();

    render(<OrgChart nodes={orgNodes} selectedNodeId="eng" onNodeSelect={onNodeSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Collapse VP Product" }));
    expect(screen.queryByText("Design Lead")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Expand VP Product" }));
    fireEvent.click(getOrgChartNode("Engineering Lead"));
    expect(onNodeSelect).toHaveBeenCalled();

    const inserted = insertOrgChartNode(orgNodes, "eng", {
      id: "ops",
      label: "Ops Lead",
    });
    const updated = updateOrgChartNode(inserted, "ops", (node) => ({
      ...node,
      label: "Ops",
    }));
    const removed = removeOrgChartNode(updated, "ops");

    expect(JSON.stringify(inserted)).toContain("Ops Lead");
    expect(JSON.stringify(updated)).toContain("Ops");
    expect(JSON.stringify(removed)).not.toContain("Ops");
  });

  test("OrgChart passes custom render context and keeps action clicks separate from selection", () => {
    const onNodeActionSelect = vi.fn();
    const onNodeSelect = vi.fn();
    const renderNode = vi.fn<NonNullable<ComponentProps<typeof OrgChart>["renderNode"]>>(
      (node, _depth, context) => (
        <span data-context-expanded={context.expanded ? "true" : "false"}>{node.label}</span>
      ),
    );

    render(
      <OrgChart
        nodes={orgNodes}
        defaultExpandedIds={["vp"]}
        selectedNodeId="vp"
        renderNode={renderNode}
        nodeActions={[{ id: "inspect", label: "Inspect node" }]}
        onNodeActionSelect={onNodeActionSelect}
        onNodeSelect={onNodeSelect}
      />,
    );

    expect(renderNode).toHaveBeenCalledWith(
      expect.objectContaining({ id: "vp" }),
      0,
      expect.objectContaining({
        expanded: true,
        hasChildren: true,
        selected: true,
      }),
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Inspect node" })[0]!);
    expect(onNodeActionSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "inspect" }),
      expect.objectContaining({ id: "vp" }),
      expect.objectContaining({ selected: true }),
    );
    expect(onNodeSelect).not.toHaveBeenCalled();
  });
});
