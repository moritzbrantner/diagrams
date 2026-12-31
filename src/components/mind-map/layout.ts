import { clampFiniteNumber } from "../diagram-geometry";

import type { MindMapFlatNode, MindMapLayout, PositionedMindMapNode } from "./types";
import type { DiagramPoint } from "../../diagram-types";

export const MIND_MAP_NODE_SIZE = { width: 176, height: 76 } as const;
/** Center of the root in the radial layout. */
export const MIND_MAP_RADIAL_CENTER = { x: 320, y: 220 } as const;
/**
 * Distance from one ring of the radial layout to the next. A ring is an ellipse, because nodes are
 * wider than they are tall: the gap to the next ring is then about the same in every direction.
 */
export const MIND_MAP_RING_SPACING = { x: 248, y: 140 } as const;
/** Distance between two levels (x) and between two leaves (y) of the tree layout. */
export const MIND_MAP_TREE_SPACING = { x: 248, y: 116 } as const;

/**
 * The smallest distance between two nodes on one ring, in ring spacings: a little more than the
 * diagonal of a node, so two nodes that far apart cannot touch in any direction.
 */
const RING_NODE_DISTANCE =
  1.1 *
  Math.hypot(
    MIND_MAP_NODE_SIZE.width / MIND_MAP_RING_SPACING.x,
    MIND_MAP_NODE_SIZE.height / MIND_MAP_RING_SPACING.y,
  );

type MindMapTree = {
  /** Root first, every node before its children, the children of a node in list order. */
  order: readonly MindMapFlatNode[];
  childrenOf: ReadonlyMap<string, readonly MindMapFlatNode[]>;
  depthOf: ReadonlyMap<string, number>;
};

/**
 * Positions the nodes of a mind map. A coordinate that a node brings along wins over the computed
 * one.
 *
 * - `radial`: the root is in the middle and every level lies on its own ring. The children of the
 *   root share the full circle, and every other node hands the sector it got on to its children,
 *   so a branch stays together. Sectors are as wide as the number of leaves they hold.
 * - `tree`: every level is a column. Every leaf has its own row, and a node with children is
 *   centered on them.
 */
export function positionMindMapNodes(
  nodes: readonly MindMapFlatNode[],
  layout: MindMapLayout,
): PositionedMindMapNode[] {
  const tree = getMindMapTree(nodes);
  const centers = layout === "tree" ? getTreeCenters(tree) : getRadialCenters(tree);
  const { width, height } = MIND_MAP_NODE_SIZE;

  return nodes.map((node) => {
    const center = centers.get(node.id) ?? { x: width / 2, y: height / 2 };

    return {
      ...node,
      x: clampFiniteNumber(node.x, center.x - width / 2),
      y: clampFiniteNumber(node.y, center.y - height / 2),
      width,
      height,
    };
  });
}

/**
 * The four points of the curve from a node to one of its children: start, two control points, end.
 * The curve joins the middles of the two sides that face each other and meets both at a right
 * angle. In the tree layout these are the left and right sides whenever the nodes are side by
 * side; in the radial layout the sides with the wider gap between them. Between nodes that
 * overlap it runs straight from center to center.
 */
export function getMindMapEdgeCurve(
  source: PositionedMindMapNode,
  target: PositionedMindMapNode,
  layout: MindMapLayout,
): [DiagramPoint, DiagramPoint, DiagramPoint, DiagramPoint] {
  const from = { x: source.x + source.width / 2, y: source.y + source.height / 2 };
  const to = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
  const gapX = Math.abs(to.x - from.x) - (source.width + target.width) / 2;
  const gapY = Math.abs(to.y - from.y) - (source.height + target.height) / 2;

  if (gapX > 0 && (layout === "tree" || gapX >= gapY)) {
    const direction = Math.sign(to.x - from.x);
    const start = { x: from.x + (direction * source.width) / 2, y: from.y };
    const end = { x: to.x - (direction * target.width) / 2, y: to.y };
    const middle = (start.x + end.x) / 2;

    return [start, { x: middle, y: start.y }, { x: middle, y: end.y }, end];
  }

  if (gapY > 0) {
    const direction = Math.sign(to.y - from.y);
    const start = { x: from.x, y: from.y + (direction * source.height) / 2 };
    const end = { x: to.x, y: to.y - (direction * target.height) / 2 };
    const middle = (start.y + end.y) / 2;

    return [start, { x: start.x, y: middle }, { x: end.x, y: middle }, end];
  }

  return [from, from, to, to];
}

/**
 * The root is the first node without a parent, or the first node. A node whose parent is not in the
 * list hangs below the root.
 */
function getMindMapTree(nodes: readonly MindMapFlatNode[]): MindMapTree {
  const root = nodes.find((node) => !node.parentId) ?? nodes[0];
  const order: MindMapFlatNode[] = [];
  const childrenOf = new Map<string, MindMapFlatNode[]>();
  const depthOf = new Map<string, number>();

  if (!root) {
    return { order, childrenOf, depthOf };
  }

  const nodeIds = new Set(nodes.map((node) => node.id));
  const candidatesOf = new Map<string, MindMapFlatNode[]>();

  for (const node of nodes) {
    if (node.id === root.id) {
      continue;
    }

    const parentId = node.parentId && nodeIds.has(node.parentId) ? node.parentId : root.id;
    const siblings = candidatesOf.get(parentId);

    if (siblings) {
      siblings.push(node);
    } else {
      candidatesOf.set(parentId, [node]);
    }
  }

  // Walking down from the root leaves out nodes that only reach each other.
  const pending = [root];

  depthOf.set(root.id, 0);

  while (pending.length) {
    const node = pending.pop()!;
    const depth = depthOf.get(node.id)!;
    const children = (candidatesOf.get(node.id) ?? []).filter((child) => !depthOf.has(child.id));

    order.push(node);
    childrenOf.set(node.id, children);

    for (const child of children) {
      depthOf.set(child.id, depth + 1);
    }

    for (let index = children.length - 1; index >= 0; index -= 1) {
      pending.push(children[index]);
    }
  }

  return { order, childrenOf, depthOf };
}

function getTreeCenters({ order, childrenOf, depthOf }: MindMapTree) {
  const rowOf = new Map<string, number>();
  let leafCount = 0;

  for (const node of order) {
    if (!childrenOf.get(node.id)?.length) {
      rowOf.set(node.id, leafCount);
      leafCount += 1;
    }
  }

  // Backwards, so the rows of the children are known when their parent is placed.
  for (let index = order.length - 1; index >= 0; index -= 1) {
    const children = childrenOf.get(order[index].id);

    if (children?.length) {
      const first = rowOf.get(children[0].id)!;
      const last = rowOf.get(children[children.length - 1].id)!;

      rowOf.set(order[index].id, (first + last) / 2);
    }
  }

  return new Map<string, DiagramPoint>(
    order.map((node) => [
      node.id,
      {
        x: depthOf.get(node.id)! * MIND_MAP_TREE_SPACING.x + MIND_MAP_NODE_SIZE.width / 2,
        y: rowOf.get(node.id)! * MIND_MAP_TREE_SPACING.y + MIND_MAP_NODE_SIZE.height / 2,
      },
    ]),
  );
}

function getRadialCenters({ order, childrenOf, depthOf }: MindMapTree) {
  const centers = new Map<string, DiagramPoint>();
  const root = order[0];

  if (!root) {
    return centers;
  }

  const leavesOf = new Map<string, number>();

  for (let index = order.length - 1; index >= 0; index -= 1) {
    const children = childrenOf.get(order[index].id) ?? [];

    leavesOf.set(
      order[index].id,
      Math.max(
        1,
        children.reduce((sum, child) => sum + leavesOf.get(child.id)!, 0),
      ),
    );
  }

  const levels: MindMapFlatNode[][] = [];

  for (const node of order) {
    (levels[depthOf.get(node.id)!] ??= []).push(node);
  }

  // The first child of the root is straight above it, the others follow clockwise.
  const firstChild = childrenOf.get(root.id)?.[0];
  const firstSector = firstChild
    ? (leavesOf.get(firstChild.id)! / leavesOf.get(root.id)!) * Math.PI * 2
    : 0;
  const sectorOf = new Map([
    [root.id, { start: -Math.PI / 2 - firstSector / 2, size: Math.PI * 2 }],
  ]);
  // The radius of every ring, in ring spacings.
  const rings = [0];

  for (let depth = 0; depth < levels.length - 1; depth += 1) {
    let smallestSector = Math.PI * 2;

    for (const parent of levels[depth]) {
      const children = childrenOf.get(parent.id) ?? [];
      const sector = sectorOf.get(parent.id)!;
      // Below the root a branch opens to at most a half circle, so it never reaches around the root.
      const size = depth === 0 ? sector.size : Math.min(sector.size, Math.PI);
      const sizePerLeaf = size / leavesOf.get(parent.id)!;
      let start = sector.start + (sector.size - size) / 2;

      for (const child of children) {
        const childSize = sizePerLeaf * leavesOf.get(child.id)!;

        sectorOf.set(child.id, { start, size: childSize });
        smallestSector = Math.min(smallestSector, childSize);
        start += childSize;
      }
    }

    // A crowded ring moves outwards until its closest neighbors are far enough apart.
    rings.push(
      Math.max(
        rings[depth] + 1,
        RING_NODE_DISTANCE / (2 * Math.sin(Math.min(smallestSector, Math.PI) / 2)),
      ),
    );
  }

  for (const node of order) {
    const sector = sectorOf.get(node.id)!;
    const angle = sector.start + sector.size / 2;
    const ring = rings[depthOf.get(node.id)!];

    centers.set(node.id, {
      x: MIND_MAP_RADIAL_CENTER.x + Math.cos(angle) * ring * MIND_MAP_RING_SPACING.x,
      y: MIND_MAP_RADIAL_CENTER.y + Math.sin(angle) * ring * MIND_MAP_RING_SPACING.y,
    });
  }

  return centers;
}
