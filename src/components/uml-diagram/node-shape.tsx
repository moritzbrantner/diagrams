import { cn } from "@moritzbrantner/ui";

import type { PositionedUmlDiagramNode } from "./types";

export function renderDefaultUmlNode(node: PositionedUmlDiagramNode) {
  return (
    <g
      data-slot="uml-diagram-node"
      data-node-id={node.id}
      data-variant={node.variant ?? "default"}
      transform={`translate(${node.x} ${node.y})`}
    >
      <rect
        width={node.width}
        height={node.height}
        rx="8"
        className={cn(
          "fill-card stroke-border",
          node.variant === "accent" && "fill-primary/5 stroke-primary/40",
          node.variant === "muted" && "fill-muted/45",
          node.variant === "warning" && "fill-yellow-500/10 stroke-yellow-500/35",
          node.variant === "danger" && "fill-destructive/10 stroke-destructive/35",
        )}
      />
      <foreignObject width={node.width} height={node.height}>
        <div className="grid h-full content-start gap-1 overflow-hidden p-3 text-sm">
          <div className="truncate font-medium leading-5">{node.label}</div>
          {node.description ? (
            <div className="line-clamp-2 text-xs leading-4 text-muted-foreground">
              {node.description}
            </div>
          ) : null}
          {node.sections?.map((section, index) => (
            <div key={section.id ?? index} className="mt-1 border-t pt-1 text-xs leading-4">
              {section.label ? (
                <div className="mb-0.5 font-medium text-muted-foreground">{section.label}</div>
              ) : null}
              {section.items.map((item, itemIndex) => (
                <div key={itemIndex} className="truncate">
                  {item}
                </div>
              ))}
            </div>
          ))}
        </div>
      </foreignObject>
      {node.annotation ? (
        <text
          data-slot="uml-diagram-node-annotation"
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
