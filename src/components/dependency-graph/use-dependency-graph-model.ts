import * as React from "react";

import { useControlledSetState } from "../diagram-utils";
import { getNearestItemForKey, useDiagramItemFocus } from "../use-diagram-item-focus";
import { withToggledId } from "../with-toggled-id";

import { positionDependencyGraphParts, positionNodes, remapDependencyGraphEdges } from "./layout";
import {
  getCollapsibleDependencyGraphNodeMap,
  getMinimizedNodeProjection,
  getMinimizedPartProjection,
} from "./projections";
import { useDependencyGraphCanvas } from "./use-dependency-graph-canvas";

import type {
  DependencyGraphEdge,
  DependencyGraphMinimizeControls,
  DependencyGraphNode,
  DependencyGraphPart,
  DependencyGraphProps,
  PositionedDependencyGraphNode,
  RenderDependencyGraphNode,
} from "./types";

type UseDependencyGraphModelOptions = DependencyGraphProps & {
  autoLayoutColumns: number;
  edges: readonly DependencyGraphEdge[];
  minimizeControls: DependencyGraphMinimizeControls;
  nodes: readonly DependencyGraphNode[];
  padding: number;
};

export function useDependencyGraphModel({
  autoLayoutColumns,
  defaultFocusedNodeId,
  defaultMinimizedNodeIds,
  defaultMinimizedPartIds,
  edges,
  enableNodeMinimize,
  focusedNodeId,
  getMinimizedNodeLabel,
  getMinimizedPartLabel,
  getNodeDisabled,
  keyboardMode,
  minimizedNodeIds,
  minimizedPartIds,
  nodes,
  onFocusedNodeIdChange,
  onMinimizedNodeIdsChange,
  onMinimizedPartIdsChange,
  onNodeDeselect,
  onNodeSelect,
  padding,
  parts,
  selectedNodeId,
  ...interactionProps
}: UseDependencyGraphModelOptions) {
  const originalPositionedNodes = React.useMemo(
    () => positionNodes(nodes, autoLayoutColumns),
    [autoLayoutColumns, nodes],
  );
  const originalNodeMap = React.useMemo(
    () => new Map(originalPositionedNodes.map((node) => [node.id, node])),
    [originalPositionedNodes],
  );
  const originalValidEdges = React.useMemo(
    () =>
      edges.filter((edge) => originalNodeMap.has(edge.source) && originalNodeMap.has(edge.target)),
    [edges, originalNodeMap],
  );
  const positionedParts = React.useMemo(
    () => positionDependencyGraphParts(parts, originalPositionedNodes),
    [parts, originalPositionedNodes],
  );
  const [currentMinimizedPartIds, setMinimizedPartIds] = useControlledSetState({
    value: minimizedPartIds,
    defaultValue: defaultMinimizedPartIds,
  });
  const partProjection = React.useMemo(
    () =>
      getMinimizedPartProjection(positionedParts, currentMinimizedPartIds, getMinimizedPartLabel),
    [currentMinimizedPartIds, getMinimizedPartLabel, positionedParts],
  );
  const resolvedEnableNodeMinimize =
    enableNodeMinimize ??
    Boolean(minimizedNodeIds || defaultMinimizedNodeIds || onMinimizedNodeIdsChange);
  const [currentMinimizedNodeIds, setMinimizedNodeIds] = useControlledSetState({
    value: minimizedNodeIds,
    defaultValue: defaultMinimizedNodeIds,
  });
  const nodeProjection = React.useMemo(
    () =>
      getMinimizedNodeProjection({
        edges: originalValidEdges,
        getMinimizedNodeLabel,
        hiddenNodeIds: partProjection.hiddenNodeIds,
        minimizedNodeIds: currentMinimizedNodeIds,
        nodeMap: originalNodeMap,
      }),
    [
      currentMinimizedNodeIds,
      getMinimizedNodeLabel,
      originalNodeMap,
      originalValidEdges,
      partProjection.hiddenNodeIds,
    ],
  );
  const hiddenNodeToProxyId = React.useMemo(
    () =>
      new Map<string, string>([
        ...partProjection.hiddenNodeToProxyId,
        ...nodeProjection.hiddenNodeToProxyId,
      ]),
    [nodeProjection.hiddenNodeToProxyId, partProjection.hiddenNodeToProxyId],
  );
  const positionedNodes = React.useMemo<RenderDependencyGraphNode[]>(
    () => [
      ...originalPositionedNodes.filter((node) => !hiddenNodeToProxyId.has(node.id)),
      ...partProjection.summaryNodes,
      ...nodeProjection.summaryNodes,
    ],
    [
      hiddenNodeToProxyId,
      nodeProjection.summaryNodes,
      originalPositionedNodes,
      partProjection.summaryNodes,
    ],
  );
  const nodeMap = React.useMemo(
    () => new Map(positionedNodes.map((node) => [node.id, node])),
    [positionedNodes],
  );
  const validEdges = React.useMemo(
    () => remapDependencyGraphEdges(originalValidEdges, hiddenNodeToProxyId, nodeMap),
    [hiddenNodeToProxyId, nodeMap, originalValidEdges],
  );
  const resolvedKeyboardMode = keyboardMode ?? (onNodeSelect ? "nodes" : "none");
  const collapsibleNodeHiddenNodes = React.useMemo(
    () =>
      getCollapsibleDependencyGraphNodeMap({
        edges: originalValidEdges,
        hiddenNodeIds: new Set([...partProjection.hiddenNodeIds, ...nodeProjection.hiddenNodeIds]),
        nodeMap: originalNodeMap,
        nodes: originalPositionedNodes,
      }),
    [
      nodeProjection.hiddenNodeIds,
      originalNodeMap,
      originalPositionedNodes,
      originalValidEdges,
      partProjection.hiddenNodeIds,
    ],
  );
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

  const togglePartMinimized = React.useCallback(
    (part: DependencyGraphPart, minimized: boolean) => {
      const nextMinimizedPartIds = withToggledId(currentMinimizedPartIds, part.id, minimized);

      setMinimizedPartIds(nextMinimizedPartIds);
      onMinimizedPartIdsChange?.(nextMinimizedPartIds, part, minimized);
    },
    [currentMinimizedPartIds, onMinimizedPartIdsChange, setMinimizedPartIds],
  );

  const toggleNodeMinimized = React.useCallback(
    (node: PositionedDependencyGraphNode, minimized: boolean) => {
      const nextMinimizedNodeIds = withToggledId(currentMinimizedNodeIds, node.id, minimized);

      setMinimizedNodeIds(nextMinimizedNodeIds);
      onMinimizedNodeIdsChange?.(nextMinimizedNodeIds, node, minimized);
    },
    [currentMinimizedNodeIds, onMinimizedNodeIdsChange, setMinimizedNodeIds],
  );

  const { bounds, canvasStyle, edgeRoutes, interaction } = useDependencyGraphCanvas({
    ...interactionProps,
    nodeMap,
    padding,
    partBounds: partProjection.expandedParts.map((part) => part.bounds),
    positionedNodes,
    validEdges,
  });

  return {
    bounds,
    canvasStyle,
    collapsibleNodeHiddenNodes,
    edgeRoutes,
    focus,
    interaction,
    positionedNodes,
    partProjection,
    resolvedEnableNodeMinimize,
    resolvedKeyboardMode,
    toggleNodeMinimized,
    togglePartMinimized,
  };
}
