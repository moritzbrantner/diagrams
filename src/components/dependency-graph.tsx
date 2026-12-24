"use client";

import * as React from "react";

import { edgeToneByKind } from "./dependency-graph/constants";
import { DependencyGraphEdgeShape } from "./dependency-graph/edge-shape";
import { DependencyGraphInteractiveNode } from "./dependency-graph/interactive-node";
import { getDependencyGraphNodeMinimizeControl } from "./dependency-graph/minimize-controls";
import { DependencyGraphPartHull } from "./dependency-graph/parts";
import { useDependencyGraphModel } from "./dependency-graph/use-dependency-graph-model";
import { DiagramArrowMarker } from "./diagram-arrow-marker";
import { DiagramCanvas, DiagramEmptyText, DiagramFigure } from "./diagram-canvas-frame";
import { useDiagramCanvasSettings } from "./diagram-utils";

import type { DependencyGraphProps } from "./dependency-graph/types";

function DependencyGraph({
  nodes,
  edges = [],
  showLegend = false,
  ariaLabel = "Dependency graph",
  caption,
  emptyMessage = "No dependencies to display.",
  padding = 32,
  autoLayoutColumns = 3,
  parts,
  minimizedPartIds,
  defaultMinimizedPartIds,
  onMinimizedPartIdsChange,
  enableNodeMinimize,
  minimizedNodeIds,
  defaultMinimizedNodeIds,
  onMinimizedNodeIdsChange,
  minimizeControls = "auto",
  getMinimizedNodeLabel,
  getMinimizedPartLabel,
  nodeActionPlacement = "inside-bottom-end",
  keyboardMode,
  focusedNodeId,
  defaultFocusedNodeId,
  onFocusedNodeIdChange,
  nodeActions,
  selectedNodeId,
  getNodeDisabled,
  renderNodeSelection,
  onNodeActionSelect,
  onNodeSelect,
  onNodeDeselect,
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
  ...figureProps
}: DependencyGraphProps) {
  const markerPrefix = React.useId().replace(/:/g, "");
  const canvasSettings = useDiagramCanvasSettings();
  const model = useDependencyGraphModel({
    autoLayoutColumns,
    defaultFocusedNodeId,
    defaultHighlightedElement,
    defaultInspectedEdgeId,
    defaultMinimizedNodeIds,
    defaultMinimizedPartIds,
    defaultSearchQuery,
    defaultViewport,
    enableNodeMinimize,
    edges,
    focusedNodeId,
    focusedSearchResult,
    getMinimizedNodeLabel,
    getMinimizedPartLabel,
    getNodeDisabled,
    getSearchText,
    highlightedElement,
    inspectedEdgeId,
    interactiveFeatures,
    keyboardMode,
    minimizeControls,
    minimizedNodeIds,
    minimizedPartIds,
    nodes,
    onFocusedNodeIdChange,
    onFocusedSearchResultChange,
    onHighlightedElementChange,
    onInspectedEdgeIdChange,
    onMinimizedNodeIdsChange,
    onMinimizedPartIdsChange,
    onNodeDeselect,
    onNodeSelect,
    onSearchQueryChange,
    onViewportChange,
    padding,
    parts,
    renderEdgeInspector,
    searchQuery,
    selectedNodeId,
    viewport,
  });
  const markerId = `dependency-graph-arrow-${markerPrefix}`;

  return (
    <DiagramFigure
      diagram="dependency-graph"
      caption={caption}
      className={className}
      {...figureProps}
    >
      <DiagramCanvas
        diagram="dependency-graph"
        ariaLabel={ariaLabel}
        interactive={Boolean(onNodeSelect || nodeActions)}
        canvasStyle={model.canvasStyle}
        svgClassName="block min-h-72 w-full min-w-160 text-foreground"
        interaction={model.interaction}
        settings={canvasSettings}
      >
        <DiagramArrowMarker id={markerId} />
        {model.positionedNodes.length ? (
          <>
            <g data-slot="dependency-graph-parts">
              {model.partProjection.expandedParts.map((part) => (
                <DependencyGraphPartHull
                  key={part.part.id}
                  positionedPart={part}
                  minimizeControls={minimizeControls}
                  onMinimize={() => model.togglePartMinimized(part.part, true)}
                />
              ))}
            </g>
            <g data-slot="dependency-graph-edges">
              {model.edgeRoutes.map(({ edge, route }) => (
                <DependencyGraphEdgeShape
                  key={edge.id}
                  edge={edge}
                  markerId={markerId}
                  route={route}
                  highlightState={model.interaction.getEdgeHighlightState(edge.id)}
                  interactionProps={model.interaction.getEdgeInteractionProps(edge.id)}
                />
              ))}
            </g>
            <g data-slot="dependency-graph-nodes">
              {model.positionedNodes.map((node) => (
                <DependencyGraphInteractiveNode
                  key={node.id}
                  node={node}
                  minimizeControl={getDependencyGraphNodeMinimizeControl({
                    collapsibleNodeHiddenNodes: model.collapsibleNodeHiddenNodes,
                    minimizeControls,
                    node,
                    nodeMinimizeEnabled: model.resolvedEnableNodeMinimize,
                    onToggleNodeMinimized: model.toggleNodeMinimized,
                    onTogglePartMinimized: model.togglePartMinimized,
                  })}
                  nodeActions={nodeActions}
                  nodeActionPlacement={nodeActionPlacement}
                  selected={selectedNodeId === node.id}
                  focused={model.focus.effectiveFocusedId === node.id}
                  disabled={Boolean(getNodeDisabled?.(node))}
                  keyboardMode={model.resolvedKeyboardMode}
                  renderNodeSelection={renderNodeSelection}
                  onNodeActionSelect={onNodeActionSelect}
                  onNodeFocus={model.focus.handleItemFocus}
                  onNodeKeyDown={model.focus.handleItemKeyDown}
                  onNodeSelect={onNodeSelect}
                  setNodeRef={(nodeId, element) => {
                    model.focus.setItemElement(nodeId, element);
                    model.interaction.setNodeElement(nodeId, element);
                  }}
                  highlightState={model.interaction.getNodeHighlightState(node.id)}
                  interactionProps={model.interaction.getNodeInteractionProps(node.id)}
                />
              ))}
            </g>
          </>
        ) : (
          <DiagramEmptyText bounds={model.bounds}>{emptyMessage}</DiagramEmptyText>
        )}
      </DiagramCanvas>
      {showLegend ? (
        <div
          data-slot="dependency-graph-legend"
          className="flex flex-wrap gap-2 border-t px-3 py-2 text-xs text-muted-foreground"
        >
          {Object.keys(edgeToneByKind).map((kind) => (
            <span key={kind} className="rounded-md border px-2 py-1">
              {kind}
            </span>
          ))}
        </div>
      ) : null}
    </DiagramFigure>
  );
}

export { DependencyGraph };
export type {
  DependencyGraphEdge,
  DependencyGraphEdgeKind,
  DependencyGraphKeyboardMode,
  DependencyGraphMinimizeControls,
  DependencyGraphNode,
  DependencyGraphNodeAction,
  DependencyGraphNodeActionPlacement,
  DependencyGraphPart,
  DependencyGraphProps,
  DependencyGraphStatus,
  PositionedDependencyGraphNode,
} from "./dependency-graph/types";
export type {
  DiagramDirection as DependencyGraphDirection,
  DiagramPoint as DependencyGraphPoint,
  DiagramTone as DependencyGraphTone,
} from "./dependency-graph/types";
