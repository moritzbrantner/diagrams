import { cn } from "@moritzbrantner/ui";

import { getUmlDiagramEdgeRoute } from "./layout";

import type { UmlDiagramEdge, UmlDiagramEdgeRenderContext, UmlDiagramMarkerIds } from "./types";
import type * as React from "react";

export function UmlDiagramMarkers({ ids }: { ids: UmlDiagramMarkerIds }) {
  return (
    <defs>
      <marker
        id={ids.arrow}
        markerHeight="8"
        markerUnits="userSpaceOnUse"
        markerWidth="8"
        orient="auto"
        refX="7"
        refY="4"
        viewBox="0 0 8 8"
      >
        <path d="M 0 0 L 8 4 L 0 8" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </marker>
      <marker
        id={ids.triangle}
        markerHeight="10"
        markerUnits="userSpaceOnUse"
        markerWidth="10"
        orient="auto"
        refX="9"
        refY="5"
        viewBox="0 0 10 10"
      >
        <path d="M 1 1 L 9 5 L 1 9 Z" className="fill-card stroke-current" strokeWidth="1.25" />
      </marker>
      <marker
        id={ids.diamond}
        markerHeight="12"
        markerUnits="userSpaceOnUse"
        markerWidth="14"
        orient="auto"
        refX="1"
        refY="6"
        viewBox="0 0 14 12"
      >
        <path
          d="M 1 6 L 7 1 L 13 6 L 7 11 Z"
          className="fill-card stroke-current"
          strokeWidth="1.25"
        />
      </marker>
      <marker
        id={ids.filledDiamond}
        markerHeight="12"
        markerUnits="userSpaceOnUse"
        markerWidth="14"
        orient="auto"
        refX="1"
        refY="6"
        viewBox="0 0 14 12"
      >
        <path d="M 1 6 L 7 1 L 13 6 L 7 11 Z" fill="currentColor" />
      </marker>
    </defs>
  );
}

export function renderDefaultUmlEdge(
  edge: UmlDiagramEdge,
  { nodes, markerIds, edgeIndex }: UmlDiagramEdgeRenderContext,
) {
  const sourceNode = nodes.get(edge.source);
  const targetNode = nodes.get(edge.target);

  if (!sourceNode || !targetNode) {
    return null;
  }

  const route = getUmlDiagramEdgeRoute(edge, sourceNode, targetNode, edgeIndex);
  const markerProps = getUmlDiagramEdgeMarkerProps(edge, markerIds);
  const isDashed = edge.kind === "dependency" || edge.kind === "realization";

  return (
    <g
      data-diagram-edge="true"
      data-slot="uml-diagram-edge-group"
      data-edge-id={edge.id}
      data-kind={edge.kind ?? "association"}
    >
      <path
        data-slot="uml-diagram-edge"
        d={route.path}
        className={cn(
          "fill-none stroke-muted-foreground",
          edge.kind === "transition" && "stroke-foreground",
          edge.className,
        )}
        strokeDasharray={isDashed ? "6 4" : undefined}
        strokeWidth="1.5"
        {...markerProps}
      />
      {edge.label ? (
        <UmlDiagramEdgeLabel x={route.labelPoint.x} y={route.labelPoint.y}>
          {edge.label}
        </UmlDiagramEdgeLabel>
      ) : null}
      {edge.sourceLabel ? (
        <UmlDiagramEdgeLabel x={route.sourceLabelPoint.x} y={route.sourceLabelPoint.y}>
          {edge.sourceLabel}
        </UmlDiagramEdgeLabel>
      ) : null}
      {edge.targetLabel ? (
        <UmlDiagramEdgeLabel x={route.targetLabelPoint.x} y={route.targetLabelPoint.y}>
          {edge.targetLabel}
        </UmlDiagramEdgeLabel>
      ) : null}
    </g>
  );
}

function UmlDiagramEdgeLabel({
  x,
  y,
  children,
}: React.PropsWithChildren<{ x: number; y: number }>) {
  return (
    <g
      data-diagram-label="true"
      data-slot="uml-diagram-edge-label"
      transform={`translate(${x} ${y})`}
    >
      <text
        textAnchor="middle"
        dominantBaseline="middle"
        paintOrder="stroke"
        className="fill-foreground stroke-card stroke-[5px] text-[11px]"
      >
        {children}
      </text>
    </g>
  );
}

function getUmlDiagramEdgeMarkerProps(edge: UmlDiagramEdge, markerIds: UmlDiagramMarkerIds) {
  const kind = edge.kind ?? "association";
  const direction = edge.direction ?? (kind === "association" ? "none" : "forward");
  const markerStart =
    kind === "aggregation"
      ? `url(#${markerIds.diamond})`
      : kind === "composition"
        ? `url(#${markerIds.filledDiamond})`
        : direction === "backward" || direction === "both"
          ? `url(#${markerIds.arrow})`
          : undefined;
  const markerEnd =
    kind === "inheritance" || kind === "realization"
      ? `url(#${markerIds.triangle})`
      : direction === "forward" || direction === "both"
        ? `url(#${markerIds.arrow})`
        : undefined;

  return {
    markerStart,
    markerEnd,
  };
}
