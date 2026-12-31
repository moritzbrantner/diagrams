import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { estimateEdgeLabelBounds, routeDiagramEdges } from "./diagram-edge-routes";
import { getAutoGridPosition } from "./diagram-geometry";

import type { DiagramBounds } from "../diagram-types";

const frame = { x: -70, y: -22, width: 140, height: 34 };
const nodeSize = { width: 188, height: 96 };

function routeLabel(
  label: string,
  nodes: readonly (DiagramBounds & { id: string })[],
): DiagramBounds {
  const labelBounds = estimateEdgeLabelBounds([label], frame)!;
  const [{ route }] = routeDiagramEdges(
    [{ source: nodes[0].id, target: nodes[1].id }],
    new Map(nodes.map((node) => [node.id, node])),
    nodes,
    () => labelBounds,
  );

  return {
    x: route.labelPoint!.x + labelBounds.x,
    y: route.labelPoint!.y + labelBounds.y,
    width: labelBounds.width,
    height: labelBounds.height,
  };
}

function overlaps(first: DiagramBounds, second: DiagramBounds) {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

describe("estimateEdgeLabelBounds", () => {
  it("makes a label as wide as its text and centers it in the frame", () => {
    const short = estimateEdgeLabelBounds(["create"], frame)!;
    const longer = estimateEdgeLabelBounds(["depends on"], frame)!;

    expect(short.width).toBeLessThan(longer.width);
    expect(longer.width).toBeLessThan(frame.width);
    expect(short.x + short.width / 2).toBe(frame.x + frame.width / 2);
    expect(short.y).toBe(frame.y);
    expect(short.height).toBeLessThan(frame.height);
  });

  it("wraps text that is wider than the frame and never outgrows the frame", () => {
    const oneLine = estimateEdgeLabelBounds(["create"], { ...frame, height: 80 })!;
    const wrapped = estimateEdgeLabelBounds(["a label that needs more than one line"], {
      ...frame,
      height: 80,
    })!;

    expect(wrapped.width).toBe(frame.width);
    expect(wrapped.height).toBeGreaterThan(oneLine.height);
    expect(estimateEdgeLabelBounds(["a label that needs more than one line"], frame)!.height).toBe(
      frame.height,
    );
  });

  it("adds a line for every part of the label and skips empty parts", () => {
    const one = estimateEdgeLabelBounds(["submit", undefined, ""], frame)!;
    const two = estimateEdgeLabelBounds(["submit", "[valid]"], { ...frame, height: 80 })!;

    expect(two.height).toBeGreaterThan(one.height);
  });

  it("assumes the whole frame for a label that is not plain text", () => {
    expect(estimateEdgeLabelBounds([createElement("strong", null, "create")], frame)).toBe(frame);
  });

  it("has no bounds without a label", () => {
    expect(estimateEdgeLabelBounds([undefined, null, ""], frame)).toBeUndefined();
  });
});

describe("edge label placement", () => {
  it("keeps a short label between two nodes at the default gap clear of both", () => {
    const nodes = [0, 1].map((index) => ({
      id: `node-${index}`,
      ...getAutoGridPosition(index, 3, undefined, nodeSize),
      ...nodeSize,
    }));

    for (const text of ["create", "imports", "depends on"]) {
      const label = routeLabel(text, nodes);

      expect(overlaps(label, nodes[0]), text).toBe(false);
      expect(overlaps(label, nodes[1]), text).toBe(false);
      expect(label.x + label.width / 2, text).toBe((nodes[0].x + nodeSize.width + nodes[1].x) / 2);
    }
  });

  it("leaves a short label on its edge in a gap that is narrower than the default", () => {
    // The start circle and the first state of the state machine story, 102 apart.
    const nodes = [
      { id: "initial", x: 0, y: 24, width: 48, height: 48 },
      { id: "draft", x: 150, y: 0, ...nodeSize },
    ];
    const label = routeLabel("create", nodes);

    expect(overlaps(label, nodes[0])).toBe(false);
    expect(overlaps(label, nodes[1])).toBe(false);
    expect(label.x + label.width / 2).toBe(99);
  });

  it("hides as little as possible of a label that does not fit between two nodes", () => {
    const nodes = [
      { id: "source", x: 0, y: 0, ...nodeSize },
      { id: "target", x: nodeSize.width + 60, y: 0, ...nodeSize },
    ];
    const label = routeLabel("a rather long label", nodes);

    // Centered, the nodes hide the same small part on both sides. Shifted, one hides far more.
    expect(label.x + label.width / 2).toBe(nodeSize.width + 30);
  });
});
