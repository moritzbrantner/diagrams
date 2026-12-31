import {
  AUTO_LAYOUT_GAP_X,
  clampFiniteNumber,
  getAutoGridPosition,
  getSpatialBounds,
} from "../diagram-utils";

import { DEFAULT_NODE_HEIGHT, DEFAULT_NODE_WIDTH, PART_HULL_PADDING } from "./constants";

import type {
  DependencyGraphEdge,
  DependencyGraphNode,
  DependencyGraphPart,
  PositionedDependencyGraphNode,
  PositionedDependencyGraphPart,
  RenderDependencyGraphEdge,
  RenderDependencyGraphNode,
} from "./types";

export function positionDependencyGraphParts(
  parts: readonly DependencyGraphPart[] | undefined,
  nodes: readonly PositionedDependencyGraphNode[],
): PositionedDependencyGraphPart[] {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const resolvedParts = parts !== undefined ? parts : inferDependencyGraphParts(nodes);

  return resolvedParts.flatMap((part) => {
    const nodeIds = new Set<string>(part.nodeIds ?? []);

    for (const node of nodes) {
      if (node.partId === part.id) {
        nodeIds.add(node.id);
      }
    }

    const partNodes = Array.from(nodeIds)
      .map((nodeId) => nodeMap.get(nodeId))
      .filter((node): node is PositionedDependencyGraphNode => Boolean(node));

    if (!partNodes.length) {
      return [];
    }

    return [
      {
        bounds: getDependencyGraphPartBounds(partNodes),
        nodeIds,
        nodes: partNodes,
        part,
      },
    ];
  });
}

export function remapDependencyGraphEdges(
  edges: readonly DependencyGraphEdge[],
  hiddenNodeToProxyId: Map<string, string>,
  nodeMap: Map<string, RenderDependencyGraphNode>,
): RenderDependencyGraphEdge[] {
  return edges.flatMap((edge) => {
    const source = hiddenNodeToProxyId.get(edge.source) ?? edge.source;
    const target = hiddenNodeToProxyId.get(edge.target) ?? edge.target;
    const remapped = source !== edge.source || target !== edge.target;

    if (!nodeMap.has(source) || !nodeMap.has(target) || (remapped && source === target)) {
      return [];
    }

    return [
      {
        ...edge,
        points: remapped ? undefined : edge.points,
        source,
        target,
        waypoints: remapped ? undefined : edge.waypoints,
      },
    ];
  });
}

export function positionNodes(
  nodes: readonly DependencyGraphNode[],
  columns: number,
): PositionedDependencyGraphNode[] {
  return nodes.map((node, index) => {
    const fallback = getAutoGridPosition(
      index,
      columns,
      { x: AUTO_LAYOUT_GAP_X, y: 72 },
      { width: DEFAULT_NODE_WIDTH, height: DEFAULT_NODE_HEIGHT },
    );
    const width = Math.max(120, clampFiniteNumber(node.width, DEFAULT_NODE_WIDTH));
    const height = Math.max(72, clampFiniteNumber(node.height, DEFAULT_NODE_HEIGHT));

    return {
      ...node,
      x: clampFiniteNumber(node.x, fallback.x),
      y: clampFiniteNumber(node.y, fallback.y),
      width,
      height,
    };
  });
}

function inferDependencyGraphParts(
  nodes: readonly PositionedDependencyGraphNode[],
): DependencyGraphPart[] {
  return Array.from(new Set(nodes.flatMap((node) => (node.partId ? [node.partId] : [])))).map(
    (partId) => ({
      id: partId,
      label: partId,
    }),
  );
}

function getDependencyGraphPartBounds(nodes: readonly PositionedDependencyGraphNode[]) {
  const bounds = getSpatialBounds(nodes);

  return {
    x: bounds.x - PART_HULL_PADDING,
    y: bounds.y - PART_HULL_PADDING,
    width: bounds.width + PART_HULL_PADDING * 2,
    height: bounds.height + PART_HULL_PADDING * 2,
  };
}
