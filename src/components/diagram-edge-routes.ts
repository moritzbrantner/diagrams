import {
  getHullRoute,
  type DiagramBounds,
  type DiagramPoint,
  type HullRoute,
  type HullRouteInput,
} from "./diagram-utils";

import type * as React from "react";

type RoutableEdge = {
  source: string;
  target: string;
  points?: readonly DiagramPoint[];
  waypoints?: readonly DiagramPoint[];
};

/**
 * Routes every edge around the visible items. An edge whose source or target is not visible is
 * left out. Routes are computed here once per render; edge shapes draw them.
 *
 * `getLabelBounds` says where an edge draws its label, see `estimateEdgeLabelBounds`.
 */
export function routeDiagramEdges<TEdge extends RoutableEdge>(
  edges: readonly TEdge[],
  itemsById: ReadonlyMap<string, HullRouteInput["source"] & { id: string }>,
  obstacles: HullRouteInput["obstacles"],
  getLabelBounds?: (edge: TEdge) => DiagramBounds | undefined,
): { edge: TEdge; route: HullRoute }[] {
  return edges.flatMap((edge, edgeIndex) => {
    const source = itemsById.get(edge.source);
    const target = itemsById.get(edge.target);

    if (!source || !target) {
      return [];
    }

    const route = getHullRoute({
      source,
      target,
      edgeIndex,
      obstacles,
      labelBounds: getLabelBounds?.(edge),
      points: edge.points,
      waypoints: edge.waypoints,
      selfLoop: source.id === target.id,
    });

    return [{ edge, route }];
  });
}

export function getRouteLabelPoint({ labelPoint, points }: HullRoute): DiagramPoint | undefined {
  return labelPoint ?? points[Math.floor(points.length / 2)] ?? points[0];
}

/** Average width of a character of a label (`text-xs`), measured generously. */
const LABEL_CHARACTER_WIDTH = 7;
const LABEL_LINE_HEIGHT = 16;
/** Padding and border of a label: left and right together, top and bottom together. */
const LABEL_BOX = { x: 18, y: 10 } as const;

/**
 * Estimates the box an edge label is drawn in, relative to its label point, so that the label can
 * be placed clear of the nodes. `frame` is the `foreignObject` of the label, also relative to the
 * label point: the label starts at its top, is centered in its width and never outgrows it. Every
 * entry of `lines` is one line of the label; empty ones are skipped.
 *
 * Text cannot be measured before it is drawn, so the width comes from the number of characters. A
 * label that is not plain text is taken to fill the frame. Without any line there is no label and
 * the result is `undefined`.
 */
export function estimateEdgeLabelBounds(
  lines: readonly React.ReactNode[],
  frame: DiagramBounds,
): DiagramBounds | undefined {
  const visibleLines = lines.filter(
    (line) => line !== null && line !== undefined && line !== "" && typeof line !== "boolean",
  );

  if (!visibleLines.length) {
    return undefined;
  }

  let textWidth = 0;
  let rows = 0;
  const maxTextWidth = Math.max(LABEL_CHARACTER_WIDTH, frame.width - LABEL_BOX.x);

  for (const line of visibleLines) {
    if (typeof line !== "string" && typeof line !== "number") {
      return frame;
    }

    const lineWidth = String(line).length * LABEL_CHARACTER_WIDTH;

    textWidth = Math.max(textWidth, Math.min(lineWidth, maxTextWidth));
    rows += Math.max(1, Math.ceil(lineWidth / maxTextWidth));
  }

  const width = textWidth + LABEL_BOX.x;

  return {
    x: frame.x + (frame.width - width) / 2,
    y: frame.y,
    width,
    height: Math.min(frame.height, rows * LABEL_LINE_HEIGHT + LABEL_BOX.y),
  };
}
