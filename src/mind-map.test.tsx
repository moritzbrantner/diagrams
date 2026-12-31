import { cleanup, render } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { MIND_MAP_RING_SPACING } from "./components/mind-map/layout";
import { MindMap, type MindMapFlatNode, type MindMapLayout } from "./mind-map";

type Box = { x: number; y: number; width: number; height: number };

const branches = ["travel", "stay", "pack", "budget"];
const leaves: Record<string, string> = {
  train: "travel",
  bikes: "travel",
  cabin: "stay",
  camping: "stay",
  rain: "pack",
  maps: "pack",
  tickets: "budget",
  food: "budget",
};
// Branches first, as a list of ideas is often written: the order must not decide the level.
const trip: MindMapFlatNode[] = [
  { id: "trip", label: "Trip" },
  ...branches.map((id) => ({ id, label: id, parentId: "trip" })),
  ...Object.entries(leaves).map(([id, parentId]) => ({ id, label: id, parentId })),
];

function renderBoxes(nodes: readonly MindMapFlatNode[], layout: MindMapLayout) {
  const { container } = render(<MindMap nodes={nodes} layout={layout} />);
  const boxes = new Map(
    Array.from(container.querySelectorAll('[data-slot="mind-map-node"]'), (shape) => [
      shape.querySelector("[data-node-id]")!.getAttribute("data-node-id")!,
      {
        x: Number(shape.getAttribute("x")),
        y: Number(shape.getAttribute("y")),
        width: Number(shape.getAttribute("width")),
        height: Number(shape.getAttribute("height")),
      },
    ]),
  );

  cleanup();

  return boxes;
}

function getCenter(box: Box) {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Where a node lies as seen from the root: the ring it is on and its direction. */
function getPolar(boxes: ReadonlyMap<string, Box>, id: string, rootId = "trip") {
  const root = getCenter(boxes.get(rootId)!);
  const center = getCenter(boxes.get(id)!);
  const dx = center.x - root.x;
  const dy = center.y - root.y;

  return {
    angle: Math.atan2(dy, dx),
    distance: Math.hypot(dx, dy),
    ring: Math.hypot(dx / MIND_MAP_RING_SPACING.x, dy / MIND_MAP_RING_SPACING.y),
  };
}

function getAngleBetween(first: number, second: number) {
  const difference = Math.abs(first - second) % (Math.PI * 2);

  return Math.min(difference, Math.PI * 2 - difference);
}

function getOverlappingPairs(boxes: ReadonlyMap<string, Box>) {
  const entries = Array.from(boxes);

  return entries.flatMap(([firstId, first], index) =>
    entries
      .slice(index + 1)
      .filter(
        ([, second]) =>
          first.x < second.x + second.width &&
          first.x + first.width > second.x &&
          first.y < second.y + second.height &&
          first.y + first.height > second.y,
      )
      .map(([secondId]) => `${firstId} and ${secondId}`),
  );
}

describe("MindMap radial layout", () => {
  test("puts every level on its own ring, further out than the one before", () => {
    const boxes = renderBoxes(trip, "radial");

    for (const branch of branches) {
      expect(getPolar(boxes, branch).ring, branch).toBeCloseTo(1);
    }

    for (const [leaf, branch] of Object.entries(leaves)) {
      expect(getPolar(boxes, leaf).ring, leaf).toBeCloseTo(2);
      expect(getPolar(boxes, leaf).distance, leaf).toBeGreaterThan(
        getPolar(boxes, branch).distance,
      );
    }
  });

  test("keeps the children of a branch in the sector of that branch", () => {
    const boxes = renderBoxes(trip, "radial");

    for (const [leaf, parent] of Object.entries(leaves)) {
      const { angle } = getPolar(boxes, leaf);
      const nearestBranch = [...branches].sort(
        (first, second) =>
          getAngleBetween(angle, getPolar(boxes, first).angle) -
          getAngleBetween(angle, getPolar(boxes, second).angle),
      )[0];

      expect(nearestBranch, leaf).toBe(parent);
    }

    // Seen from the root, a branch lies between its children.
    for (const branch of branches) {
      const [first, second] = Object.keys(leaves).filter((leaf) => leaves[leaf] === branch);
      const { angle } = getPolar(boxes, branch);

      expect(
        getAngleBetween(angle, getPolar(boxes, first).angle) +
          getAngleBetween(angle, getPolar(boxes, second).angle),
        branch,
      ).toBeCloseTo(getAngleBetween(getPolar(boxes, first).angle, getPolar(boxes, second).angle));
    }
  });

  test("keeps the first branch straight above the root", () => {
    const boxes = renderBoxes(trip, "radial");

    expect(getCenter(boxes.get("travel")!).x).toBeCloseTo(getCenter(boxes.get("trip")!).x);
    expect(boxes.get("travel")!.y).toBeLessThan(boxes.get("trip")!.y);
  });

  test("lets no two nodes overlap, however many a ring holds", () => {
    const crowded: MindMapFlatNode[] = [
      { id: "root", label: "Root" },
      ...Array.from({ length: 9 }, (_, index) => ({
        id: `branch-${index}`,
        label: `Branch ${index}`,
        parentId: "root",
      })),
      ...Array.from({ length: 12 }, (_, index) => ({
        id: `leaf-${index}`,
        label: `Leaf ${index}`,
        parentId: `branch-${index % 3}`,
      })),
      { id: "deep-0", label: "Deep 0", parentId: "leaf-0" },
      { id: "deep-1", label: "Deep 1", parentId: "leaf-0" },
    ];

    expect(getOverlappingPairs(renderBoxes(crowded, "radial"))).toEqual([]);
    expect(getOverlappingPairs(renderBoxes(trip, "radial"))).toEqual([]);
  });
});

describe("MindMap tree layout", () => {
  test("gives every level a column and centers a node on its children", () => {
    const boxes = renderBoxes(trip, "tree");
    const centerY = (id: string) => getCenter(boxes.get(id)!).y;

    for (const branch of branches) {
      const [first, second] = Object.keys(leaves).filter((leaf) => leaves[leaf] === branch);

      expect(boxes.get(branch)!.x, branch).toBeGreaterThan(boxes.get("trip")!.x);
      expect(boxes.get(branch)!.x, branch).toBe(boxes.get("travel")!.x);
      expect(boxes.get(first)!.x, first).toBeGreaterThan(boxes.get(branch)!.x);
      expect(boxes.get(first)!.x, first).toBe(boxes.get("train")!.x);
      expect(centerY(branch), branch).toBeCloseTo((centerY(first) + centerY(second)) / 2);
    }

    expect(centerY("trip")).toBeCloseTo((centerY("travel") + centerY("budget")) / 2);
    expect(getOverlappingPairs(boxes)).toEqual([]);
  });
});

describe("MindMap coordinates", () => {
  test.each(["radial", "tree"] as const)(
    "keeps the coordinates a node brings along in the %s layout",
    (layout) => {
      const placed = trip.map((node) =>
        node.id === "train"
          ? { ...node, x: 900, y: -40 }
          : node.id === "pack"
            ? { ...node, x: 12 }
            : node,
      );
      const computed = renderBoxes(trip, layout);
      const boxes = renderBoxes(placed, layout);

      expect(boxes.get("train")).toMatchObject({ x: 900, y: -40 });
      expect(boxes.get("pack")).toMatchObject({ x: 12, y: computed.get("pack")!.y });

      for (const [id, box] of computed) {
        if (id !== "train" && id !== "pack") {
          expect(boxes.get(id), id).toEqual(box);
        }
      }
    },
  );
});

describe("MindMap edges", () => {
  function renderEdges(layout: MindMapLayout) {
    const { container } = render(<MindMap nodes={trip} layout={layout} />);
    // One edge for every node but the root, in the order of the nodes.
    const edges = new Map(
      Array.from(container.querySelectorAll('[data-slot="mind-map-edge"]'), (path, index) => {
        const numbers = path
          .getAttribute("d")!
          .match(/-?\d+(\.\d+)?/g)!
          .map(Number);

        return [
          trip[index + 1].id,
          { start: { x: numbers[0], y: numbers[1] }, end: { x: numbers[6], y: numbers[7] } },
        ];
      }),
    );

    cleanup();

    return edges;
  }

  test("run from the right side of a node to the left side of its child in a tree", () => {
    const boxes = renderBoxes(trip, "tree");
    const edges = renderEdges("tree");

    for (const [id, parentId] of [...Object.entries(leaves), ["budget", "trip"]]) {
      const parent = boxes.get(parentId)!;
      const child = boxes.get(id)!;

      expect(edges.get(id), id).toEqual({
        start: { x: parent.x + parent.width, y: getCenter(parent).y },
        end: { x: child.x, y: getCenter(child).y },
      });
    }
  });

  test("join the sides that face each other in the radial layout", () => {
    const boxes = renderBoxes(trip, "radial");
    const edges = renderEdges("radial");
    const root = boxes.get("trip")!;
    const above = boxes.get("travel")!;

    expect(edges.get("travel")).toEqual({
      start: { x: getCenter(root).x, y: root.y },
      end: { x: getCenter(above).x, y: above.y + above.height },
    });
  });
});
