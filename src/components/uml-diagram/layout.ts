import type {
  PositionedUmlDiagramNode,
  UmlDiagramBounds,
  UmlDiagramEdge,
  UmlDiagramNode,
  UmlDiagramPoint,
} from "./types";

const DEFAULT_NODE_SIZE = {
  width: 200,
  height: 96,
} as const;

const UML_AUTO_LAYOUT_GAP = {
  x: 96,
  y: 80,
} as const;

export function getPositionedUmlDiagramNodes(
  nodes: readonly UmlDiagramNode[],
  autoLayoutColumns?: number,
): PositionedUmlDiagramNode[] {
  const columns = autoLayoutColumns ?? Math.max(1, Math.ceil(Math.sqrt(nodes.length)));
  const seenIds = new Set<string>();

  return nodes.flatMap((node, index) => {
    if (seenIds.has(node.id)) {
      return [];
    }

    seenIds.add(node.id);
    const width = node.width ?? DEFAULT_NODE_SIZE.width;
    const height = node.height ?? DEFAULT_NODE_SIZE.height;
    const column = index % columns;
    const row = Math.floor(index / columns);

    return [
      {
        ...node,
        width,
        height,
        x: node.x ?? column * (width + UML_AUTO_LAYOUT_GAP.x),
        y: node.y ?? row * (height + UML_AUTO_LAYOUT_GAP.y),
      },
    ];
  });
}

export function getUmlDiagramBounds(
  nodes: readonly PositionedUmlDiagramNode[],
  edges: readonly UmlDiagramEdge[] = [],
): UmlDiagramBounds {
  if (!nodes.length) {
    return {
      x: 0,
      y: 0,
      width: 640,
      height: 280,
    };
  }

  const points = nodes.flatMap((node) => [
    { x: node.x, y: node.y },
    { x: node.x + node.width, y: node.y + node.height },
  ]);

  for (const edge of edges) {
    if (edge.points) {
      points.push(...edge.points);
    }
  }

  const minX = Math.min(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxX = Math.max(...points.map((point) => point.x));
  const maxY = Math.max(...points.map((point) => point.y));

  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

export function getUmlDiagramEdgeRoute(
  edge: UmlDiagramEdge,
  sourceNode: PositionedUmlDiagramNode,
  targetNode: PositionedUmlDiagramNode,
  edgeIndex: number,
) {
  const sourceCenter = getUmlDiagramNodeCenter(sourceNode);
  const targetCenter = getUmlDiagramNodeCenter(targetNode);

  if (sourceNode.id === targetNode.id) {
    const offset = 28 + (edgeIndex % 3) * 16;
    const start = {
      x: sourceNode.x + sourceNode.width,
      y: sourceNode.y + sourceNode.height * 0.35,
    };
    const end = { x: sourceNode.x + sourceNode.width, y: sourceNode.y + sourceNode.height * 0.68 };
    const c1 = { x: start.x + offset, y: start.y - offset };
    const c2 = { x: end.x + offset, y: end.y + offset };

    return {
      path: `M ${start.x} ${start.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${end.x} ${end.y}`,
      labelPoint: {
        x: sourceNode.x + sourceNode.width + offset + 12,
        y: sourceNode.y + sourceNode.height / 2,
      },
      sourceLabelPoint: { x: start.x + 8, y: start.y - 8 },
      targetLabelPoint: { x: end.x + 8, y: end.y + 8 },
    };
  }

  const source = getUmlDiagramBoundaryPoint(sourceNode, targetCenter);
  const target = getUmlDiagramBoundaryPoint(targetNode, sourceCenter);
  const points = [source, ...(edge.points ?? []), target];
  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const labelPoint = edge.points?.length
    ? edge.points[Math.floor(edge.points.length / 2)]
    : getUmlDiagramMidpoint(source, target);
  const sourceLabelPoint = getUmlDiagramMidpoint(source, points[1] ?? target, 0.35);
  const targetLabelPoint = getUmlDiagramMidpoint(points[points.length - 2] ?? source, target, 0.65);

  return {
    path,
    labelPoint,
    sourceLabelPoint,
    targetLabelPoint,
  };
}

function getUmlDiagramNodeCenter(node: PositionedUmlDiagramNode): UmlDiagramPoint {
  return {
    x: node.x + node.width / 2,
    y: node.y + node.height / 2,
  };
}

function getUmlDiagramBoundaryPoint(
  node: PositionedUmlDiagramNode,
  toward: UmlDiagramPoint,
): UmlDiagramPoint {
  const center = getUmlDiagramNodeCenter(node);
  const dx = toward.x - center.x;
  const dy = toward.y - center.y;
  const halfWidth = node.width / 2;
  const halfHeight = node.height / 2;

  if (Math.abs(dx) * halfHeight > Math.abs(dy) * halfWidth) {
    return {
      x: center.x + (dx > 0 ? halfWidth : -halfWidth),
      y: center.y + (dy * halfWidth) / Math.max(Math.abs(dx), 1),
    };
  }

  return {
    x: center.x + (dx * halfHeight) / Math.max(Math.abs(dy), 1),
    y: center.y + (dy > 0 ? halfHeight : -halfHeight),
  };
}

function getUmlDiagramMidpoint(
  start: UmlDiagramPoint,
  end: UmlDiagramPoint,
  ratio = 0.5,
): UmlDiagramPoint {
  return {
    x: start.x + (end.x - start.x) * ratio,
    y: start.y + (end.y - start.y) * ratio,
  };
}
