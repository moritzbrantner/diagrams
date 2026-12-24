import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { UmlDiagram } from "./diagram";

import type {
  PositionedUmlDiagramNode,
  UmlClass,
  UmlClassDiagramProps,
  UmlDiagramNode,
} from "./types";

const UML_CLASS_ROW_HEIGHT = 22;
const UML_CLASS_HEADER_HEIGHT = 48;
const UML_CLASS_SECTION_PADDING = 18;

export function UmlClassDiagram({
  classes,
  relationships = [],
  ariaLabel = "UML class diagram",
  ...props
}: UmlClassDiagramProps) {
  const nodes = React.useMemo(() => classes.map(getUmlClassNode), [classes]);

  return (
    <UmlDiagram
      ariaLabel={ariaLabel}
      nodes={nodes}
      edges={relationships}
      renderNode={renderUmlClassNode}
      {...props}
    />
  );
}

function renderUmlClassNode(node: PositionedUmlDiagramNode) {
  const classKind = node.kind;

  return (
    <g
      data-slot="uml-class-diagram-class"
      data-node-id={node.id}
      data-kind={classKind}
      transform={`translate(${node.x} ${node.y})`}
    >
      <rect width={node.width} height={node.height} rx="4" className="fill-card stroke-border" />
      <foreignObject width={node.width} height={node.height}>
        <div className="flex h-full flex-col text-xs">
          <div className="grid min-h-12 place-items-center border-b px-3 py-2 text-center">
            {node.annotation ? (
              <div className="text-[10px] leading-4 text-muted-foreground">{node.annotation}</div>
            ) : null}
            <div
              className={cn(
                "max-w-full truncate text-sm font-semibold leading-5",
                classKind === "abstract" && "italic",
              )}
            >
              {node.label}
            </div>
          </div>
          {node.sections?.map((section, sectionIndex) => (
            <div
              key={section.id ?? sectionIndex}
              data-slot="uml-class-diagram-section"
              className="min-h-8 border-b px-3 py-2 last:border-b-0"
            >
              {section.label ? (
                <div className="mb-1 text-[10px] font-medium uppercase tracking-normal text-muted-foreground">
                  {section.label}
                </div>
              ) : null}
              {section.items.length ? (
                <div className="grid gap-1">
                  {section.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="truncate font-mono leading-4">
                      {item}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-4" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </foreignObject>
    </g>
  );
}

function getUmlClassNode(umlClass: UmlClass): UmlDiagramNode {
  const attributes = umlClass.attributes ?? [];
  const operations = umlClass.operations ?? [];
  const sectionCount = 2;
  const itemCount = Math.max(1, attributes.length) + Math.max(1, operations.length);
  const stereotype =
    umlClass.stereotype ??
    (umlClass.kind === "interface"
      ? "<<interface>>"
      : umlClass.kind === "enum"
        ? "<<enumeration>>"
        : undefined);

  return {
    id: umlClass.id,
    label: umlClass.name,
    x: umlClass.x,
    y: umlClass.y,
    width: umlClass.width ?? 220,
    height:
      umlClass.height ??
      UML_CLASS_HEADER_HEIGHT +
        itemCount * UML_CLASS_ROW_HEIGHT +
        sectionCount * UML_CLASS_SECTION_PADDING,
    kind: umlClass.kind ?? "class",
    annotation: stereotype,
    sections: [
      {
        id: "attributes",
        label: "Attributes",
        items: attributes,
      },
      {
        id: "operations",
        label: "Operations",
        items: operations,
      },
    ],
  };
}
