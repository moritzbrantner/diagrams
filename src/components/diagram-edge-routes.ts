import {
  getHullRoute,
  type DiagramPoint,
  type HullRoute,
  type HullRouteInput,
} from "./diagram-utils";

type RoutableEdge = {
  source: string;
  target: string;
  points?: readonly DiagramPoint[];
  waypoints?: readonly DiagramPoint[];
};

/**
 * Routes every edge around the visible items. An edge whose source or target is not visible is
 * left out. Routes are computed here once per render; edge shapes draw them.
 */
export function routeDiagramEdges<TEdge extends RoutableEdge>(
  edges: readonly TEdge[],
  itemsById: ReadonlyMap<string, HullRouteInput["source"] & { id: string }>,
  obstacles: HullRouteInput["obstacles"],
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
