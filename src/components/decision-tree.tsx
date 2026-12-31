"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { DiagramCanvas, DiagramEmptyText, DiagramFigure } from "./diagram-canvas-frame";
import { estimateEdgeLabelBounds, getRouteLabelPoint } from "./diagram-edge-routes";
import { DiagramSvgToggleButton } from "./diagram-item-buttons";
import {
  clampFiniteNumber,
  DiagramSvgItemInteraction,
  getDiagramCanvasStyle,
  type DiagramItemAction,
  defaultEdgeToneClasses,
  defaultToneClasses,
  getHullRoute,
  getReactNodeAccessibleName,
  getSpatialBounds,
  isActivationKey,
  pointsToPath,
  useDiagramCanvasInteractions,
  useDiagramCanvasSettings,
  useControlledSetState,
  type DiagramInteractiveProps,
  type HullRoute,
  type DiagramTone,
} from "./diagram-utils";
import { getNearestItemForKey, useDiagramItemFocus } from "./use-diagram-item-focus";
import { withToggledId } from "./with-toggled-id";

export type DecisionTreeNodeKind = "decision" | "outcome" | "action";

export type DecisionTreeNode = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  kind?: DecisionTreeNodeKind;
  tone?: DiagramTone;
  children?: readonly DecisionTreeBranch[];
};

export type DecisionTreeBranch = {
  id: string;
  label?: React.ReactNode;
  target?: DecisionTreeNode;
  tone?: DiagramTone;
};

export type DecisionTreeFlatNode = Omit<DecisionTreeNode, "children"> & {
  x?: number;
  y?: number;
};

export type DecisionTreeEdge = {
  id: string;
  source: string;
  target: string;
  label?: React.ReactNode;
  tone?: DiagramTone;
};

export type DecisionTreeNodeAction = DiagramItemAction<PositionedDecisionTreeNode>;

export type DecisionTreeBranchAction = {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: (edge: DecisionTreeEdge) => void;
};

export type DecisionTreeLayout = "tree" | "manual";

export type DecisionTreeProps = Omit<React.ComponentProps<"figure">, "children"> & {
  root?: DecisionTreeNode;
  nodes?: readonly DecisionTreeFlatNode[];
  edges?: readonly DecisionTreeEdge[];
  layout?: DecisionTreeLayout;
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  padding?: number;
  autoLayoutColumns?: number;
  selectedNodeId?: string | null;
  focusedNodeId?: string | null;
  defaultFocusedNodeId?: string | null;
  keyboardMode?: "tree" | "nodes" | "none";
  getNodeDisabled?: (node: PositionedDecisionTreeNode) => boolean;
  renderNodeSelection?: (node: PositionedDecisionTreeNode) => React.ReactNode;
  nodeActions?:
    | readonly DecisionTreeNodeAction[]
    | ((node: PositionedDecisionTreeNode) => readonly DecisionTreeNodeAction[]);
  onNodeSelect?: (node: PositionedDecisionTreeNode) => void;
  onNodeDeselect?: () => void;
  onFocusedNodeIdChange?: (node: PositionedDecisionTreeNode | null) => void;
  onNodeActionSelect?: (action: DecisionTreeNodeAction, node: PositionedDecisionTreeNode) => void;
  expandedNodeIds?: readonly string[];
  defaultExpandedNodeIds?: readonly string[];
  onExpandedNodeIdsChange?: (
    nodeIds: string[],
    node: PositionedDecisionTreeNode,
    expanded: boolean,
  ) => void;
  branchActions?:
    | readonly DecisionTreeBranchAction[]
    | ((edge: DecisionTreeEdge) => readonly DecisionTreeBranchAction[]);
  onBranchSelect?: (edge: DecisionTreeEdge) => void;
} & DiagramInteractiveProps<PositionedDecisionTreeNode, DecisionTreeEdge>;

type PositionedDecisionTreeNode = DecisionTreeFlatNode & {
  x: number;
  y: number;
  width: number;
  height: number;
};

const NODE_WIDTH = 188;
const NODE_HEIGHT = 88;
const LEVEL_GAP = 128;
const SIBLING_GAP = 72;
/** The `foreignObject` of a branch label, relative to its label point. */
const BRANCH_LABEL_FRAME = { x: -54, y: -20, width: 108, height: 30 } as const;

function DecisionTree({
  root,
  nodes = [],
  edges = [],
  layout = "tree",
  ariaLabel = "Decision tree",
  caption,
  emptyMessage = "No decisions to display.",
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
  branchActions,
  onBranchSelect,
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
}: DecisionTreeProps) {
  const canvasSettings = useDiagramCanvasSettings();
  const { flatNodes: allFlatNodes, flatEdges: allFlatEdges } = React.useMemo(
    () => (root ? flattenRoot(root) : { flatNodes: [...nodes], flatEdges: [...edges] }),
    [edges, nodes, root],
  );
  const allNodeIds = React.useMemo(() => allFlatNodes.map((node) => node.id), [allFlatNodes]);
  const [internalExpandedNodeIds, setInternalExpandedNodeIds] = useControlledSetState({
    value: expandedNodeIds,
    defaultValue: defaultExpandedNodeIds ?? allNodeIds,
  });
  const { flatNodes, flatEdges } = React.useMemo(
    () => filterExpandedDecisionTree(allFlatNodes, allFlatEdges, internalExpandedNodeIds),
    [allFlatEdges, allFlatNodes, internalExpandedNodeIds],
  );
  const positionedNodes = React.useMemo(
    () => positionNodes(flatNodes, flatEdges, layout),
    [flatEdges, flatNodes, layout],
  );
  const nodeMap = React.useMemo(
    () => new Map(positionedNodes.map((node) => [node.id, node])),
    [positionedNodes],
  );
  const validEdges = flatEdges.filter(
    (edge) => nodeMap.has(edge.source) && nodeMap.has(edge.target),
  );
  const resolvedKeyboardMode =
    keyboardMode ?? (onNodeSelect || nodeActions || onExpandedNodeIdsChange ? "tree" : "none");
  const focus = useDiagramItemFocus({
    items: positionedNodes,
    enabled: resolvedKeyboardMode !== "none",
    focusedId: focusedNodeId,
    defaultFocusedId: defaultFocusedNodeId,
    selectedId: selectedNodeId,
    isItemDisabled: getNodeDisabled,
    getNextItem: (node, key, enabledNodes) => {
      if (resolvedKeyboardMode === "tree") {
        const childEdge = validEdges.find((edge) => edge.source === node.id);
        const parentEdge = validEdges.find((edge) => edge.target === node.id);

        if (key === "ArrowRight" && childEdge) {
          return nodeMap.get(childEdge.target);
        }

        if (key === "ArrowLeft" && parentEdge) {
          return nodeMap.get(parentEdge.source);
        }
      }

      return getNearestItemForKey(node, key, enabledNodes);
    },
    onFocusedItemChange: onFocusedNodeIdChange,
    onSelect: onNodeSelect,
    onDeselect: onNodeDeselect,
  });
  const toggleExpanded = React.useCallback(
    (node: PositionedDecisionTreeNode, expanded: boolean) => {
      const nextNodeIds = withToggledId(internalExpandedNodeIds, node.id, expanded);

      setInternalExpandedNodeIds(nextNodeIds);
      onExpandedNodeIdsChange?.(nextNodeIds, node, expanded);
    },
    [internalExpandedNodeIds, onExpandedNodeIdsChange, setInternalExpandedNodeIds],
  );
  const edgeRoutes = validEdges.map((edge, index) => ({
    edge,
    route: getHullRoute({
      source: nodeMap.get(edge.source)!,
      target: nodeMap.get(edge.target)!,
      edgeIndex: index,
      obstacles: positionedNodes,
      // Branch actions are buttons inside the label, so its text says nothing about its width.
      labelBounds: branchActions
        ? BRANCH_LABEL_FRAME
        : estimateEdgeLabelBounds([edge.label], BRANCH_LABEL_FRAME),
    }),
  }));
  const routePoints = edgeRoutes.flatMap(({ route }) => route.points);
  const bounds = getSpatialBounds(positionedNodes, routePoints);
  const canvasStyle = getDiagramCanvasStyle(bounds, {
    minHeight: 320,
    minWidth: 640,
    padding,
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
      label: edge.label,
      kind: edge.tone,
      direction: "forward",
      labelPoint: getRouteLabelPoint(route),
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

  return (
    <DiagramFigure
      diagram="decision-tree"
      data-layout={layout}
      caption={caption}
      className={className}
      {...props}
    >
      <DiagramCanvas
        diagram="decision-tree"
        ariaLabel={ariaLabel}
        interactive={Boolean(onNodeSelect || nodeActions || onBranchSelect)}
        canvasStyle={canvasStyle}
        interaction={interaction}
        settings={canvasSettings}
      >
        {positionedNodes.length ? (
          <>
            <g data-slot="decision-tree-edges">
              {edgeRoutes.map(({ edge, route }) => (
                <DecisionEdgeShape
                  key={edge.id}
                  edge={edge}
                  route={route}
                  branchActions={branchActions}
                  onBranchSelect={onBranchSelect}
                  highlightState={interaction.getEdgeHighlightState(edge.id)}
                  interactionProps={interaction.getEdgeInteractionProps(edge.id)}
                />
              ))}
            </g>
            <g data-slot="decision-tree-nodes">
              {positionedNodes.map((node) => (
                <DiagramSvgItemInteraction
                  key={node.id}
                  item={node}
                  slot="decision-tree-node"
                  selected={selectedNodeId === node.id}
                  focused={focus.effectiveFocusedId === node.id}
                  disabled={Boolean(getNodeDisabled?.(node))}
                  keyboardMode={resolvedKeyboardMode === "none" ? "none" : "nodes"}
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
                  <DecisionNodeShape node={node} />
                  {onExpandedNodeIdsChange || expandedNodeIds || defaultExpandedNodeIds ? (
                    allFlatEdges.some((edge) => edge.source === node.id) ? (
                      <DiagramSvgToggleButton
                        slot="decision-tree-node-action"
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

function DecisionEdgeShape({
  edge,
  route,
  branchActions,
  onBranchSelect,
  highlightState,
  interactionProps,
}: {
  edge: DecisionTreeEdge;
  route: HullRoute;
  branchActions?: DecisionTreeProps["branchActions"];
  onBranchSelect?: DecisionTreeProps["onBranchSelect"];
  highlightState?: "active" | "related" | "dimmed";
  interactionProps?: React.SVGProps<SVGGElement>;
}) {
  const points = route.points;
  const labelPoint = getRouteLabelPoint(route);
  const resolvedActions =
    typeof branchActions === "function" ? branchActions(edge) : (branchActions ?? []);

  return (
    <g
      data-diagram-edge="true"
      data-slot="decision-tree-edge"
      data-highlight-state={highlightState}
      role={onBranchSelect ? "button" : undefined}
      aria-label={onBranchSelect ? getReactNodeAccessibleName(edge.label, edge.id) : undefined}
      aria-describedby={interactionProps?.["aria-describedby"]}
      tabIndex={onBranchSelect ? 0 : interactionProps?.tabIndex}
      className={cn(
        "data-[highlight-state=dimmed]:[&>path]:opacity-25",
        onBranchSelect && "cursor-pointer outline-none",
      )}
      onClick={
        onBranchSelect || interactionProps?.onClick
          ? (event) => {
              interactionProps?.onClick?.(event);
              onBranchSelect?.(edge);
            }
          : undefined
      }
      onPointerEnter={interactionProps?.onPointerEnter}
      onPointerLeave={interactionProps?.onPointerLeave}
      onFocus={interactionProps?.onFocus}
      onBlur={interactionProps?.onBlur}
      onKeyDown={
        onBranchSelect || interactionProps?.onKeyDown
          ? (event) => {
              interactionProps?.onKeyDown?.(event);
              if (onBranchSelect && isActivationKey(event)) {
                event.preventDefault();
                onBranchSelect(edge);
              }
            }
          : undefined
      }
    >
      <path
        d={pointsToPath(points)}
        fill="none"
        pointerEvents={onBranchSelect ? "none" : undefined}
        strokeWidth={2}
        className={defaultEdgeToneClasses[edge.tone ?? "default"]}
      />
      {edge.label && labelPoint ? (
        <foreignObject
          data-diagram-label="true"
          x={labelPoint.x + BRANCH_LABEL_FRAME.x}
          y={labelPoint.y + BRANCH_LABEL_FRAME.y}
          width={BRANCH_LABEL_FRAME.width}
          height={BRANCH_LABEL_FRAME.height}
        >
          <div className="mx-auto flex w-fit max-w-full items-center justify-center gap-1 rounded-md border bg-background px-2 py-1 text-center text-xs text-muted-foreground shadow-sm">
            {edge.label}
            {resolvedActions.map((action) => (
              <button
                key={action.id}
                type="button"
                data-slot="decision-tree-branch-action"
                aria-label={getReactNodeAccessibleName(action.label, action.id)}
                disabled={action.disabled}
                className="inline-flex size-5 items-center justify-center rounded-sm border bg-background text-[10px] text-foreground disabled:opacity-50"
                onClick={(event) => {
                  event.stopPropagation();
                  action.onSelect?.(edge);
                  onBranchSelect?.(edge);
                }}
              >
                {action.icon ?? action.label}
              </button>
            ))}
          </div>
        </foreignObject>
      ) : null}
    </g>
  );
}

function DecisionNodeShape({ node }: { node: PositionedDecisionTreeNode }) {
  const tone =
    node.tone ??
    (node.kind === "outcome" ? "success" : node.kind === "action" ? "accent" : "default");

  return (
    <foreignObject
      data-slot="decision-tree-node"
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
    >
      <div
        data-node-id={node.id}
        data-kind={node.kind ?? "decision"}
        data-tone={tone}
        className={cn(
          "grid size-full content-center gap-1 rounded-md border p-3 text-center text-sm shadow-sm",
          defaultToneClasses[tone],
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

function flattenRoot(root: DecisionTreeNode) {
  const flatNodes: DecisionTreeFlatNode[] = [];
  const flatEdges: DecisionTreeEdge[] = [];

  function visit(node: DecisionTreeNode) {
    flatNodes.push({
      id: node.id,
      label: node.label,
      description: node.description,
      kind: node.kind,
      tone: node.tone,
    });

    for (const branch of node.children ?? []) {
      if (!branch.target) {
        continue;
      }

      flatEdges.push({
        id: branch.id,
        source: node.id,
        target: branch.target.id,
        label: branch.label,
        tone: branch.tone,
      });
      visit(branch.target);
    }
  }

  visit(root);
  return { flatNodes, flatEdges };
}

function positionNodes(
  nodes: readonly DecisionTreeFlatNode[],
  edges: readonly DecisionTreeEdge[],
  layout: DecisionTreeLayout,
): PositionedDecisionTreeNode[] {
  if (layout === "manual") {
    return nodes.map((node, index) => ({
      ...node,
      x: clampFiniteNumber(node.x, (index % 3) * (NODE_WIDTH + SIBLING_GAP)),
      y: clampFiniteNumber(node.y, Math.floor(index / 3) * (NODE_HEIGHT + LEVEL_GAP)),
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    }));
  }

  const levels = new Map<string, number>();
  const targets = new Set(edges.map((edge) => edge.target));
  const roots = nodes.filter((node) => !targets.has(node.id));
  const queue = roots.length
    ? roots.map((node) => ({ id: node.id, level: 0 }))
    : nodes.slice(0, 1).map((node) => ({ id: node.id, level: 0 }));

  for (let index = 0; index < queue.length; index += 1) {
    const item = queue[index];

    if (levels.has(item.id)) {
      continue;
    }

    levels.set(item.id, item.level);
    for (const edge of edges.filter((candidate) => candidate.source === item.id)) {
      queue.push({ id: edge.target, level: item.level + 1 });
    }
  }

  const levelCounts = new Map<number, number>();

  return nodes.map((node) => {
    const level = levels.get(node.id) ?? 0;
    const slot = levelCounts.get(level) ?? 0;
    levelCounts.set(level, slot + 1);

    return {
      ...node,
      x: slot * (NODE_WIDTH + SIBLING_GAP),
      y: level * (NODE_HEIGHT + LEVEL_GAP),
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    };
  });
}

function filterExpandedDecisionTree(
  nodes: readonly DecisionTreeFlatNode[],
  edges: readonly DecisionTreeEdge[],
  expandedNodeIds: ReadonlySet<string>,
) {
  const targets = new Set(edges.map((edge) => edge.target));
  const roots = nodes.filter((node) => !targets.has(node.id));
  const visibleNodeIds = new Set<string>();
  const queue = roots.length
    ? roots.map((node) => node.id)
    : nodes.slice(0, 1).map((node) => node.id);

  while (queue.length) {
    const nodeId = queue.shift()!;
    if (visibleNodeIds.has(nodeId)) {
      continue;
    }

    visibleNodeIds.add(nodeId);

    if (!expandedNodeIds.has(nodeId)) {
      continue;
    }

    for (const edge of edges) {
      if (edge.source === nodeId) {
        queue.push(edge.target);
      }
    }
  }

  return {
    flatNodes: nodes.filter((node) => visibleNodeIds.has(node.id)),
    flatEdges: edges.filter(
      (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target),
    ),
  };
}

export { DecisionTree };
export type { DiagramTone as DecisionTreeTone, PositionedDecisionTreeNode };
