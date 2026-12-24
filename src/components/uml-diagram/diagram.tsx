import * as React from "react";

import { DiagramCanvas, DiagramEmptyText, DiagramFigure } from "../diagram-canvas-frame";
import { DiagramSvgItemInteraction } from "../diagram-svg-interaction";
import {
  getDiagramCanvasStyle,
  useDiagramCanvasInteractions,
  useDiagramCanvasSettings,
} from "../diagram-utils";
import { getNearestItemForKey, useDiagramItemFocus } from "../use-diagram-item-focus";

import { renderDefaultUmlEdge, UmlDiagramMarkers } from "./edge-shape";
import {
  getPositionedUmlDiagramNodes,
  getUmlDiagramBounds,
  getUmlDiagramEdgeRoute,
} from "./layout";
import { renderDefaultUmlNode } from "./node-shape";

import type { PositionedUmlDiagramNode, UmlDiagramMarkerIds, UmlDiagramProps } from "./types";

const nodeInteractionClasses = {
  selectable: "cursor-pointer focus-visible:[&_[data-slot='uml-diagram-node-focus']]:stroke-ring",
  highlight:
    "transition-opacity data-[highlight-state=related]:opacity-100 data-[disabled=true]:data-[highlight-state=related]:opacity-60 data-[highlight-state=dimmed]:opacity-25 data-[highlight-state=active]:[&_[data-slot='uml-diagram-node']>div]:ring-2 data-[highlight-state=active]:[&_[data-slot='uml-diagram-node']>div]:ring-ring/60",
};

export function UmlDiagram({
  nodes,
  edges = [],
  ariaLabel = "UML diagram",
  caption,
  emptyMessage = "No diagram elements.",
  padding = 32,
  autoLayoutColumns,
  selectedNodeId,
  nodeActions,
  keyboardMode,
  focusedNodeId,
  defaultFocusedNodeId,
  onFocusedNodeIdChange,
  nodeActionPlacement = "inside-bottom-end",
  getNodeDisabled,
  renderNodeSelection,
  onNodeSelect,
  onNodeDeselect,
  onNodeActionSelect,
  renderNode = renderDefaultUmlNode,
  renderEdge = renderDefaultUmlEdge,
  interactiveFeatures,
  viewport,
  defaultViewport,
  onViewportChange,
  highlightedElement,
  defaultHighlightedElement,
  onHighlightedElementChange,
  searchQuery,
  defaultSearchQuery,
  onSearchQueryChange,
  focusedSearchResult,
  onFocusedSearchResultChange,
  getSearchText,
  inspectedEdgeId,
  defaultInspectedEdgeId,
  onInspectedEdgeIdChange,
  renderEdgeInspector,
  className,
  ...props
}: UmlDiagramProps) {
  const markerPrefix = React.useId().replace(/:/g, "");
  const canvasSettings = useDiagramCanvasSettings();
  const positionedNodes = React.useMemo(
    () => getPositionedUmlDiagramNodes(nodes, autoLayoutColumns),
    [nodes, autoLayoutColumns],
  );
  const nodeMap = React.useMemo(
    () => new Map(positionedNodes.map((node) => [node.id, node])),
    [positionedNodes],
  );
  const resolvedKeyboardMode = keyboardMode ?? (onNodeSelect ? "nodes" : "none");
  const focus = useDiagramItemFocus({
    items: positionedNodes,
    enabled: resolvedKeyboardMode === "nodes",
    focusedId: focusedNodeId,
    defaultFocusedId: defaultFocusedNodeId,
    selectedId: selectedNodeId,
    isItemDisabled: getNodeDisabled,
    getNextItem: getNearestItemForKey,
    onFocusedItemChange: onFocusedNodeIdChange,
    onSelect: onNodeSelect,
    onDeselect: onNodeSelect ? onNodeDeselect : undefined,
  });
  const bounds = getUmlDiagramBounds(positionedNodes, edges);
  const canvasStyle = getDiagramCanvasStyle(bounds, {
    minHeight: 256,
    minWidth: 640,
    padding,
  });
  const edgeRoutes = edges.flatMap((edge, edgeIndex) => {
    const source = nodeMap.get(edge.source);
    const target = nodeMap.get(edge.target);

    if (!source || !target) {
      return [];
    }

    return [{ edge, edgeIndex, route: getUmlDiagramEdgeRoute(edge, source, target, edgeIndex) }];
  });
  const interaction = useDiagramCanvasInteractions({
    interactiveFeatures,
    contentBounds: bounds,
    nodes: positionedNodes.map((node) => ({
      id: node.id,
      item: node,
      label: node.label,
      bounds: { x: node.x, y: node.y, width: node.width, height: node.height },
    })),
    edges: edgeRoutes.map(({ edge, route }) => ({
      id: edge.id,
      item: edge,
      sourceId: edge.source,
      targetId: edge.target,
      label: edge.label ?? edge.sourceLabel ?? edge.targetLabel,
      kind: edge.kind,
      direction: edge.direction,
      labelPoint: route.labelPoint,
    })),
    viewport,
    defaultViewport,
    onViewportChange,
    highlightedElement,
    defaultHighlightedElement,
    onHighlightedElementChange,
    searchQuery,
    defaultSearchQuery,
    onSearchQueryChange,
    focusedSearchResult,
    onFocusedSearchResultChange,
    inspectedEdgeId,
    defaultInspectedEdgeId,
    onInspectedEdgeIdChange,
    getSearchText,
    renderEdgeInspector,
    padding,
  });
  const markerIds: UmlDiagramMarkerIds = {
    arrow: `uml-arrow-${markerPrefix}`,
    diamond: `uml-diamond-${markerPrefix}`,
    filledDiamond: `uml-filled-diamond-${markerPrefix}`,
    triangle: `uml-triangle-${markerPrefix}`,
  };

  return (
    <DiagramFigure
      diagram="uml-diagram"
      caption={caption}
      captionSlot="uml-diagram-caption"
      className={className}
      {...props}
    >
      <DiagramCanvas
        diagram="uml-diagram"
        ariaLabel={ariaLabel}
        interactive={Boolean(onNodeSelect || nodeActions)}
        canvasStyle={canvasStyle}
        svgClassName="block min-h-64 w-full min-w-160 text-foreground"
        interaction={interaction}
        settings={canvasSettings}
        scrollAreaProps={{
          role: undefined,
          tabIndex: 0,
          "aria-label": `${ariaLabel} viewport`,
          className:
            "relative overflow-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
        }}
      >
        <UmlDiagramMarkers ids={markerIds} />
        {positionedNodes.length ? (
          <>
            <g data-slot="uml-diagram-edges">
              {edgeRoutes.map(({ edge, edgeIndex }) => (
                <g
                  key={edge.id}
                  data-slot="uml-diagram-edge-interaction"
                  data-edge-id={edge.id}
                  data-highlight-state={interaction.getEdgeHighlightState(edge.id)}
                  className="transition-opacity data-[highlight-state=dimmed]:opacity-25"
                  {...interaction.getEdgeInteractionProps(edge.id)}
                >
                  {renderEdge(edge, {
                    nodes: nodeMap,
                    markerIds,
                    edgeIndex,
                    showLabels: canvasSettings.showLabels,
                  })}
                </g>
              ))}
            </g>
            <g data-slot="uml-diagram-nodes">
              {positionedNodes.map((node) => (
                <DiagramSvgItemInteraction
                  key={node.id}
                  item={node}
                  slot="uml-diagram-node"
                  idAttribute="data-node-id"
                  classNames={nodeInteractionClasses}
                  nameFromContent={false}
                  actionPlacement={nodeActionPlacement}
                  mergeActionClassNames
                  selected={selectedNodeId === node.id}
                  focused={focus.effectiveFocusedId === node.id}
                  disabled={Boolean(getNodeDisabled?.(node))}
                  keyboardMode={resolvedKeyboardMode}
                  actions={
                    typeof nodeActions === "function" ? nodeActions(node) : (nodeActions ?? [])
                  }
                  renderSelection={renderNodeSelection}
                  onSelect={onNodeSelect}
                  onFocus={focus.handleItemFocus}
                  onKeyDown={focus.handleItemKeyDown}
                  onActionSelect={onNodeActionSelect}
                  setItemRef={(nodeId, element) => {
                    focus.setItemElement(nodeId, element);
                    interaction.setNodeElement(nodeId, element);
                  }}
                  highlightState={interaction.getNodeHighlightState(node.id)}
                  interactionProps={interaction.getNodeInteractionProps(node.id)}
                >
                  <UmlDiagramNodeContent node={node} renderNode={renderNode} />
                </DiagramSvgItemInteraction>
              ))}
            </g>
          </>
        ) : (
          <DiagramEmptyText bounds={bounds} slot="uml-diagram-empty">
            {emptyMessage}
          </DiagramEmptyText>
        )}
      </DiagramCanvas>
    </DiagramFigure>
  );
}

/** A component of its own, so that `renderNode` runs once per node and not inside the diagram. */
function UmlDiagramNodeContent({
  node,
  renderNode,
}: {
  node: PositionedUmlDiagramNode;
  renderNode: NonNullable<UmlDiagramProps["renderNode"]>;
}) {
  return renderNode(node);
}
