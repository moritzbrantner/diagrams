"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { DiagramCanvas, DiagramEmptyText, DiagramFigure } from "./diagram-canvas-frame";
import { DiagramSvgToggleButton } from "./diagram-item-buttons";
import {
  DiagramSvgItemInteraction,
  getDiagramCanvasStyle,
  type DiagramItemAction,
  defaultEdgeToneClasses,
  defaultToneClasses,
  getReactNodeAccessibleName,
  getSpatialBounds,
  type DiagramTone,
  useControlledSetState,
  useDiagramCanvasInteractions,
} from "./diagram-utils";
import { getMindMapEdgeCurve, positionMindMapNodes } from "./mind-map/layout";
import { getNearestItemForKey, useDiagramItemFocus } from "./use-diagram-item-focus";
import { withToggledId } from "./with-toggled-id";

import type { MindMapFlatNode, MindMapLayout, PositionedMindMapNode } from "./mind-map/types";

export type MindMapNode = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  tone?: DiagramTone;
  children?: readonly MindMapNode[];
};

export type MindMapNodeAction = DiagramItemAction<PositionedMindMapNode>;

export type MindMapProps = Omit<React.ComponentProps<"figure">, "children"> & {
  root?: MindMapNode;
  nodes?: readonly MindMapFlatNode[];
  /**
   * `radial` (the default) puts the root in the middle, every level on its own ring and every
   * branch in its own sector. `tree` puts every level in a column and centers a node on its
   * children. A node that has `x` or `y` keeps it.
   */
  layout?: MindMapLayout;
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  padding?: number;
  selectedNodeId?: string | null;
  focusedNodeId?: string | null;
  defaultFocusedNodeId?: string | null;
  keyboardMode?: "nodes" | "none";
  getNodeDisabled?: (node: PositionedMindMapNode) => boolean;
  renderNodeSelection?: (node: PositionedMindMapNode) => React.ReactNode;
  nodeActions?:
    | readonly MindMapNodeAction[]
    | ((node: PositionedMindMapNode) => readonly MindMapNodeAction[]);
  onNodeSelect?: (node: PositionedMindMapNode) => void;
  onNodeDeselect?: () => void;
  onFocusedNodeIdChange?: (node: PositionedMindMapNode | null) => void;
  onNodeActionSelect?: (action: MindMapNodeAction, node: PositionedMindMapNode) => void;
  expandedNodeIds?: readonly string[];
  defaultExpandedNodeIds?: readonly string[];
  onExpandedNodeIdsChange?: (
    nodeIds: string[],
    node: PositionedMindMapNode,
    expanded: boolean,
  ) => void;
};

function MindMap({
  root,
  nodes = [],
  layout = "radial",
  ariaLabel = "Mind map",
  caption,
  emptyMessage = "No mind map nodes.",
  padding = 32,
  selectedNodeId,
  focusedNodeId,
  defaultFocusedNodeId,
  keyboardMode,
  getNodeDisabled,
  renderNodeSelection,
  nodeActions,
  onNodeSelect,
  onNodeDeselect,
  onFocusedNodeIdChange,
  onNodeActionSelect,
  expandedNodeIds,
  defaultExpandedNodeIds,
  onExpandedNodeIdsChange,
  className,
  ...props
}: MindMapProps) {
  const allFlatNodes = React.useMemo(() => (root ? flattenRoot(root) : [...nodes]), [nodes, root]);
  const allNodeIds = React.useMemo(() => allFlatNodes.map((node) => node.id), [allFlatNodes]);
  const [internalExpandedNodeIds, setInternalExpandedNodeIds] = useControlledSetState({
    value: expandedNodeIds,
    defaultValue: defaultExpandedNodeIds ?? allNodeIds,
  });
  const flatNodes = React.useMemo(
    () => filterExpandedMindMapNodes(allFlatNodes, internalExpandedNodeIds),
    [allFlatNodes, internalExpandedNodeIds],
  );
  const positionedNodes = React.useMemo(
    () => positionMindMapNodes(flatNodes, layout),
    [flatNodes, layout],
  );
  const nodeMap = React.useMemo(
    () => new Map(positionedNodes.map((node) => [node.id, node])),
    [positionedNodes],
  );
  const edges = positionedNodes
    .filter((node) => node.parentId && nodeMap.has(node.parentId))
    .map((node) => ({ source: nodeMap.get(node.parentId!)!, target: node }));
  const resolvedKeyboardMode = keyboardMode ?? (onNodeSelect || nodeActions ? "nodes" : "none");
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
    onDeselect: onNodeDeselect,
  });
  const toggleExpanded = React.useCallback(
    (node: PositionedMindMapNode, expanded: boolean) => {
      const nextNodeIds = withToggledId(internalExpandedNodeIds, node.id, expanded);

      setInternalExpandedNodeIds(nextNodeIds);
      onExpandedNodeIdsChange?.(nextNodeIds, node, expanded);
    },
    [internalExpandedNodeIds, onExpandedNodeIdsChange, setInternalExpandedNodeIds],
  );
  const bounds = getSpatialBounds(positionedNodes);
  const canvasStyle = getDiagramCanvasStyle(bounds, {
    minHeight: 320,
    minWidth: 640,
    padding,
  });
  const interaction = useDiagramCanvasInteractions({
    interactiveFeatures: { viewport: true },
    contentBounds: bounds,
    nodes: positionedNodes.map((node) => ({
      id: node.id,
      item: node,
      label: node.label,
      bounds: { x: node.x, y: node.y, width: node.width, height: node.height },
    })),
    edges: edges.map(({ source, target }) => ({
      id: `${source.id}-${target.id}`,
      item: { source, target },
      sourceId: source.id,
      targetId: target.id,
    })),
    padding,
  });

  return (
    <DiagramFigure
      diagram="mind-map"
      data-layout={layout}
      caption={caption}
      className={className}
      {...props}
    >
      <DiagramCanvas
        diagram="mind-map"
        ariaLabel={ariaLabel}
        interactive={Boolean(
          onNodeSelect ||
          nodeActions ||
          onExpandedNodeIdsChange ||
          expandedNodeIds ||
          defaultExpandedNodeIds,
        )}
        canvasStyle={canvasStyle}
        interaction={interaction}
      >
        {positionedNodes.length ? (
          <>
            <g data-slot="mind-map-edges">
              {edges.map((edge) => (
                <MindMapEdgeShape
                  key={`${edge.source.id}-${edge.target.id}`}
                  edge={edge}
                  layout={layout}
                />
              ))}
            </g>
            <g data-slot="mind-map-nodes">
              {positionedNodes.map((node) => (
                <DiagramSvgItemInteraction
                  key={node.id}
                  item={node}
                  slot="mind-map-node"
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
                  setItemRef={focus.setItemElement}
                >
                  <MindMapNodeShape node={node} />
                  {onExpandedNodeIdsChange || expandedNodeIds || defaultExpandedNodeIds ? (
                    allFlatNodes.some((item) => item.parentId === node.id) ? (
                      <DiagramSvgToggleButton
                        slot="mind-map-node-action"
                        ariaLabel={`${internalExpandedNodeIds.has(node.id) ? "Hide" : "Show"} ${getReactNodeAccessibleName(node.label, node.id)}`}
                        x={node.x + node.width - 64}
                        y={node.y - 14}
                        width={56}
                        onToggle={() => toggleExpanded(node, !internalExpandedNodeIds.has(node.id))}
                      >
                        {internalExpandedNodeIds.has(node.id) ? "Hide" : "Show"}
                      </DiagramSvgToggleButton>
                    ) : null
                  ) : null}
                </DiagramSvgItemInteraction>
              ))}
            </g>
          </>
        ) : (
          <DiagramEmptyText bounds={bounds}>{emptyMessage}</DiagramEmptyText>
        )}
      </DiagramCanvas>
    </DiagramFigure>
  );
}

function MindMapEdgeShape({
  edge,
  layout,
}: {
  edge: { source: PositionedMindMapNode; target: PositionedMindMapNode };
  layout: MindMapLayout;
}) {
  const [start, firstControl, secondControl, end] = getMindMapEdgeCurve(
    edge.source,
    edge.target,
    layout,
  );

  return (
    <path
      data-slot="mind-map-edge"
      d={`M ${start.x} ${start.y} C ${firstControl.x} ${firstControl.y}, ${secondControl.x} ${secondControl.y}, ${end.x} ${end.y}`}
      fill="none"
      strokeWidth={2}
      className={defaultEdgeToneClasses.muted}
    />
  );
}

function MindMapNodeShape({ node }: { node: PositionedMindMapNode }) {
  return (
    <foreignObject
      data-slot="mind-map-node"
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
    >
      <div
        data-node-id={node.id}
        data-tone={node.tone ?? "default"}
        className={cn(
          "grid size-full content-center gap-1 rounded-md border p-3 text-center text-sm shadow-sm",
          defaultToneClasses[node.tone ?? "default"],
        )}
      >
        <div className="font-medium leading-5">{node.label}</div>
        {node.description ? (
          <div className="line-clamp-2 text-xs leading-4 text-muted-foreground">
            {node.description}
          </div>
        ) : null}
      </div>
    </foreignObject>
  );
}

function flattenRoot(root: MindMapNode) {
  const flatNodes: MindMapFlatNode[] = [];

  function visit(node: MindMapNode, parentId?: string) {
    flatNodes.push({
      id: node.id,
      label: node.label,
      description: node.description,
      parentId,
      tone: node.tone,
    });

    for (const child of node.children ?? []) {
      visit(child, node.id);
    }
  }

  visit(root);
  return flatNodes;
}

function filterExpandedMindMapNodes(
  nodes: readonly MindMapFlatNode[],
  expandedNodeIds: ReadonlySet<string>,
) {
  const rootNode = nodes.find((node) => !node.parentId) ?? nodes[0];

  if (!rootNode) {
    return [];
  }

  const visibleNodeIds = new Set<string>();
  const queue = [rootNode.id];

  while (queue.length) {
    const nodeId = queue.shift()!;
    if (visibleNodeIds.has(nodeId)) {
      continue;
    }

    visibleNodeIds.add(nodeId);

    if (!expandedNodeIds.has(nodeId)) {
      continue;
    }

    for (const child of nodes.filter((node) => node.parentId === nodeId)) {
      queue.push(child.id);
    }
  }

  return nodes.filter((node) => visibleNodeIds.has(node.id));
}

export { MindMap };
export type { DiagramTone as MindMapTone, MindMapFlatNode, MindMapLayout, PositionedMindMapNode };
