import { getArrowMarkerProps } from "../diagram-arrow-marker";
import { getRouteLabelPoint } from "../diagram-edge-routes";
import { defaultEdgeToneClasses, pointsToPath, type HullRoute } from "../diagram-utils";

import { EDGE_LABEL_FRAME, edgeToneByKind } from "./constants";

import type { RenderDependencyGraphEdge } from "./types";
import type * as React from "react";

export function DependencyGraphEdgeShape({
  edge,
  markerId,
  route,
  highlightState,
  interactionProps,
}: {
  edge: RenderDependencyGraphEdge;
  markerId: string;
  route: HullRoute;
  highlightState?: "active" | "related" | "dimmed";
  interactionProps?: React.SVGProps<SVGGElement>;
}) {
  const labelPoint = getRouteLabelPoint(route);
  const tone = edgeToneByKind[edge.kind ?? "runtime"];

  return (
    <g
      data-diagram-edge="true"
      data-slot="dependency-graph-edge"
      data-kind={edge.kind ?? "runtime"}
      data-highlight-state={highlightState}
      className="data-[highlight-state=dimmed]:[&>path]:opacity-25"
      {...interactionProps}
    >
      <path
        d={pointsToPath(route.points)}
        fill="none"
        strokeWidth={2}
        strokeDasharray={edge.kind === "optional" ? "6 6" : undefined}
        className={defaultEdgeToneClasses[tone]}
        {...getArrowMarkerProps(edge.direction, markerId)}
      />
      {edge.label && labelPoint ? (
        <foreignObject
          data-diagram-label="true"
          x={labelPoint.x + EDGE_LABEL_FRAME.x}
          y={labelPoint.y + EDGE_LABEL_FRAME.y}
          width={EDGE_LABEL_FRAME.width}
          height={EDGE_LABEL_FRAME.height}
        >
          <div
            data-slot="dependency-graph-edge-label"
            className="mx-auto flex w-fit max-w-full rounded-md border bg-background px-2 py-1 text-center text-xs text-muted-foreground shadow-sm"
          >
            {edge.label}
          </div>
        </foreignObject>
      ) : null}
    </g>
  );
}
