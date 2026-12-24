import * as React from "react";

import { UmlDiagram } from "./diagram";

import type {
  PositionedUmlDiagramNode,
  UmlDiagramNode,
  UmlState,
  UmlStateDiagramProps,
  UmlStateKind,
} from "./types";

const UML_STATE_ACTIVITY_HEIGHT = 20;
const UML_STATE_HEADER_HEIGHT = 48;
const UML_STATE_SIMPLE_SIZE = 36;
const UML_STATE_BAR_WIDTH = 88;
const UML_STATE_BAR_HEIGHT = 16;

export function UmlStateDiagram({
  states,
  transitions = [],
  ariaLabel = "UML state diagram",
  ...props
}: UmlStateDiagramProps) {
  const nodes = React.useMemo(() => states.map(getUmlStateNode), [states]);
  const edges = React.useMemo(
    () => transitions.map((transition) => ({ kind: "transition" as const, ...transition })),
    [transitions],
  );

  return (
    <UmlDiagram
      ariaLabel={ariaLabel}
      nodes={nodes}
      edges={edges}
      renderNode={renderUmlStateNode}
      {...props}
    />
  );
}

function renderUmlStateNode(node: PositionedUmlDiagramNode) {
  const kind = (node.kind ?? "default") as UmlStateKind | "default";
  const centerX = node.x + node.width / 2;
  const centerY = node.y + node.height / 2;

  if (kind === "initial") {
    return (
      <g data-slot="uml-state-diagram-state" data-node-id={node.id} data-kind={kind}>
        <circle cx={centerX} cy={centerY} r="10" className="fill-foreground" />
      </g>
    );
  }

  if (kind === "final") {
    return (
      <g data-slot="uml-state-diagram-state" data-node-id={node.id} data-kind={kind}>
        <circle cx={centerX} cy={centerY} r="14" className="fill-card stroke-foreground" />
        <circle cx={centerX} cy={centerY} r="9" className="fill-foreground" />
      </g>
    );
  }

  if (kind === "choice") {
    const points = [
      `${centerX},${node.y}`,
      `${node.x + node.width},${centerY}`,
      `${centerX},${node.y + node.height}`,
      `${node.x},${centerY}`,
    ].join(" ");

    return (
      <g data-slot="uml-state-diagram-state" data-node-id={node.id} data-kind={kind}>
        <polygon points={points} className="fill-card stroke-border" />
      </g>
    );
  }

  if (kind === "history") {
    return (
      <g data-slot="uml-state-diagram-state" data-node-id={node.id} data-kind={kind}>
        <circle cx={centerX} cy={centerY} r="16" className="fill-card stroke-border" />
        <text
          x={centerX}
          y={centerY + 5}
          textAnchor="middle"
          className="fill-foreground text-sm font-semibold"
        >
          H
        </text>
      </g>
    );
  }

  if (kind === "fork" || kind === "join") {
    return (
      <g data-slot="uml-state-diagram-state" data-node-id={node.id} data-kind={kind}>
        <rect
          x={node.x}
          y={node.y}
          width={node.width}
          height={node.height}
          rx="3"
          className="fill-foreground"
        />
      </g>
    );
  }

  return (
    <g
      data-slot="uml-state-diagram-state"
      data-node-id={node.id}
      data-kind="state"
      transform={`translate(${node.x} ${node.y})`}
    >
      <rect width={node.width} height={node.height} rx="12" className="fill-card stroke-border" />
      <foreignObject width={node.width} height={node.height}>
        <div className="flex h-full flex-col text-xs">
          <div className="grid min-h-12 place-items-center border-b px-3 py-2 text-center">
            <div className="max-w-full truncate text-sm font-semibold leading-5">{node.label}</div>
          </div>
          {node.sections?.map((section, sectionIndex) => (
            <div key={section.id ?? sectionIndex} className="grid gap-1 px-3 py-2">
              {section.items.map((item, itemIndex) => (
                <div key={itemIndex} className="truncate font-mono leading-4">
                  {item}
                </div>
              ))}
            </div>
          ))}
        </div>
      </foreignObject>
      {node.annotation ? (
        <text
          data-slot="uml-state-diagram-state-annotation"
          x={node.width}
          y="-8"
          textAnchor="end"
          className="fill-muted-foreground text-[10px]"
        >
          {node.annotation}
        </text>
      ) : null}
    </g>
  );
}

function getUmlStateNode(state: UmlState): UmlDiagramNode {
  const kind = state.kind ?? "state";
  const activities = state.activities ?? [];

  if (kind === "initial" || kind === "final" || kind === "choice" || kind === "history") {
    return {
      id: state.id,
      label: state.label ?? kind,
      x: state.x,
      y: state.y,
      width: state.width ?? UML_STATE_SIMPLE_SIZE,
      height: state.height ?? UML_STATE_SIMPLE_SIZE,
      kind,
      annotation: state.annotation,
    };
  }

  if (kind === "fork" || kind === "join") {
    return {
      id: state.id,
      label: state.label ?? kind,
      x: state.x,
      y: state.y,
      width: state.width ?? UML_STATE_BAR_WIDTH,
      height: state.height ?? UML_STATE_BAR_HEIGHT,
      kind,
      annotation: state.annotation,
    };
  }

  return {
    id: state.id,
    label: state.label ?? state.id,
    x: state.x,
    y: state.y,
    width: state.width ?? 188,
    height:
      state.height ??
      UML_STATE_HEADER_HEIGHT + Math.max(1, activities.length) * UML_STATE_ACTIVITY_HEIGHT + 16,
    kind,
    annotation: state.annotation,
    sections: activities.length
      ? [
          {
            id: "activities",
            items: activities,
          },
        ]
      : undefined,
  };
}
