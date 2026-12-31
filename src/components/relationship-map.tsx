"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { DiagramArrowMarker, getArrowMarkerProps } from "./diagram-arrow-marker";
import { DiagramCanvas, DiagramEmptyText, DiagramFigure } from "./diagram-canvas-frame";
import {
  estimateEdgeLabelBounds,
  getRouteLabelPoint,
  routeDiagramEdges,
} from "./diagram-edge-routes";
import { DiagramSvgToggleButton } from "./diagram-item-buttons";
import { DiagramSvgItemInteraction } from "./diagram-svg-interaction";
import {
  AUTO_LAYOUT_GAP_X,
  getReactNodeAccessibleName,
  getDiagramCanvasStyle,
  getSpatialBounds,
  pointsToPath,
  useDiagramCanvasInteractions,
  useDiagramCanvasSettings,
  useControlledSetState,
  type DiagramInteractiveProps,
  type HullRoute,
  type DiagramPoint,
} from "./diagram-utils";
import { getNearestItemForKey, useDiagramItemFocus } from "./use-diagram-item-focus";
import { withToggledId } from "./with-toggled-id";

type RelationshipMapEdgeKind = "default" | "dependency" | "blocking" | "success" | "risk";
type RelationshipMapDirection = "forward" | "backward" | "both" | "none";
type RelationshipMapTone = "default" | "accent" | "success" | "warning" | "danger" | "muted";

type RelationshipMapPoint = {
  x: number;
  y: number;
};

type RelationshipMapNode = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  group?: React.ReactNode;
  groupId?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  tone?: RelationshipMapTone;
};

type RelationshipMapEdge = {
  id: string;
  source: string;
  target: string;
  label?: React.ReactNode;
  kind?: RelationshipMapEdgeKind;
  direction?: RelationshipMapDirection;
  points?: RelationshipMapPoint[];
  waypoints?: readonly DiagramPoint[];
};

type RelationshipMapNodeAction = {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: (node: PositionedRelationshipMapNode) => void;
};

type PositionedRelationshipMapNode = RelationshipMapNode &
  Required<Pick<RelationshipMapNode, "x" | "y">> & {
    width: number;
    height: number;
  };

type RelationshipMapProps = Omit<React.ComponentProps<"figure">, "children"> & {
  nodes: readonly RelationshipMapNode[];
  edges?: readonly RelationshipMapEdge[];
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  padding?: number;
  autoLayoutColumns?: number;
  selectedNodeId?: string | null;
  focusedNodeId?: string | null;
  defaultFocusedNodeId?: string | null;
  keyboardMode?: "nodes" | "none";
  getNodeDisabled?: (node: PositionedRelationshipMapNode) => boolean;
  renderNodeSelection?: (node: PositionedRelationshipMapNode) => React.ReactNode;
  nodeActions?:
    | readonly RelationshipMapNodeAction[]
    | ((node: PositionedRelationshipMapNode) => readonly RelationshipMapNodeAction[]);
  onNodeSelect?: (node: PositionedRelationshipMapNode) => void;
  onNodeDeselect?: () => void;
  onFocusedNodeIdChange?: (node: PositionedRelationshipMapNode | null) => void;
  onNodeActionSelect?: (
    action: RelationshipMapNodeAction,
    node: PositionedRelationshipMapNode,
  ) => void;
  collapsedGroupIds?: readonly string[];
  defaultCollapsedGroupIds?: readonly string[];
  onCollapsedGroupIdsChange?: (groupIds: string[], groupId: string, collapsed: boolean) => void;
} & DiagramInteractiveProps<PositionedRelationshipMapNode, RelationshipMapEdge>;

type RenderRelationshipMapNode = PositionedRelationshipMapNode & {
  summary?: {
    groupId: string;
    hiddenNodes: readonly PositionedRelationshipMapNode[];
  };
};

const GROUP_SUMMARY_PREFIX = "__relationship-map-group-summary-";

const DEFAULT_NODE_WIDTH = 184;
const DEFAULT_NODE_HEIGHT = 92;
const AUTO_LAYOUT_GAP = { x: AUTO_LAYOUT_GAP_X, y: 72 } as const;
/** The `foreignObject` of an edge label, relative to its label point. */
const EDGE_LABEL_FRAME = { x: -70, y: -26, width: 140, height: 32 } as const;

const nodeToneClasses: Record<RelationshipMapTone, string> = {
  default: "border-border bg-background",
  accent: "border-primary/40 bg-primary/5",
  success: "border-emerald-500/40 bg-emerald-500/10",
  warning: "border-amber-500/50 bg-amber-500/10",
  danger: "border-destructive/40 bg-destructive/10",
  muted: "border-border bg-muted/60",
};

const nodeHighlightClass =
  "transition-opacity data-[highlight-state=related]:opacity-100 data-[disabled=true]:data-[highlight-state=related]:opacity-60 data-[highlight-state=active]:[&_[data-slot='relationship-map-node']>div]:ring-2 data-[highlight-state=active]:[&_[data-slot='relationship-map-node']>div]:ring-ring/60";

const edgeKindClasses: Record<RelationshipMapEdgeKind, string> = {
  default: "stroke-muted-foreground",
  dependency: "stroke-primary",
  blocking: "stroke-destructive",
  success: "stroke-emerald-600 dark:stroke-emerald-400",
  risk: "stroke-amber-600 dark:stroke-amber-400",
};

function RelationshipMap({
  nodes,
  edges = [],
  ariaLabel = "Relationship map",
  caption,
  emptyMessage = "No relationships to display.",
  padding = 32,
  autoLayoutColumns,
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
  collapsedGroupIds,
  defaultCollapsedGroupIds,
  onCollapsedGroupIdsChange,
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
}: RelationshipMapProps) {
  const markerPrefix = React.useId().replace(/:/g, "");
  const canvasSettings = useDiagramCanvasSettings();
  const originalPositionedNodes = React.useMemo(
    () => getPositionedNodes(nodes, autoLayoutColumns),
    [nodes, autoLayoutColumns],
  );
  const [internalCollapsedGroups, setInternalCollapsedGroups] = useControlledSetState({
    value: collapsedGroupIds,
    defaultValue: defaultCollapsedGroupIds,
  });
  const projection = React.useMemo(
    () => getRelationshipMapGroupProjection(originalPositionedNodes, internalCollapsedGroups),
    [internalCollapsedGroups, originalPositionedNodes],
  );
  const positionedNodes = React.useMemo<RenderRelationshipMapNode[]>(
    () => [
      ...originalPositionedNodes.filter((node) => !projection.hiddenNodeToProxyId.has(node.id)),
      ...projection.summaryNodes,
    ],
    [originalPositionedNodes, projection.hiddenNodeToProxyId, projection.summaryNodes],
  );
  const nodeMap = React.useMemo(
    () => new Map(positionedNodes.map((node) => [node.id, node])),
    [positionedNodes],
  );
  const validEdges = edges
    .map((edge) => ({
      ...edge,
      source: projection.hiddenNodeToProxyId.get(edge.source) ?? edge.source,
      target: projection.hiddenNodeToProxyId.get(edge.target) ?? edge.target,
    }))
    .filter((edge) => edge.source !== edge.target || nodeMap.has(edge.source))
    .filter((edge) => nodeMap.has(edge.source) && nodeMap.has(edge.target));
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
  const toggleGroup = React.useCallback(
    (groupId: string, collapsed: boolean) => {
      const nextGroupIds = withToggledId(internalCollapsedGroups, groupId, collapsed);

      setInternalCollapsedGroups(nextGroupIds);
      onCollapsedGroupIdsChange?.(nextGroupIds, groupId, collapsed);
    },
    [internalCollapsedGroups, onCollapsedGroupIdsChange, setInternalCollapsedGroups],
  );
  const edgeRoutes = routeDiagramEdges(validEdges, nodeMap, positionedNodes, getEdgeLabelBounds);
  const routePoints = edgeRoutes.flatMap(({ route }) => route.points);
  const bounds = getSpatialBounds(positionedNodes, routePoints, {
    x: 0,
    y: 0,
    width: 640,
    height: 320,
  });
  const canvasStyle = getDiagramCanvasStyle(bounds, {
    minHeight: 288,
    minWidth: 640,
    padding,
  });
  const nodeDescriptors = React.useMemo(
    () =>
      positionedNodes.map((node) => ({
        id: node.id,
        item: node,
        label: node.label,
        bounds: { x: node.x, y: node.y, width: node.width, height: node.height },
      })),
    [positionedNodes],
  );
  const edgeDescriptors = React.useMemo(
    () =>
      edgeRoutes.map(({ edge, route }) => ({
        id: edge.id,
        item: edge,
        sourceId: edge.source,
        targetId: edge.target,
        label: edge.label,
        kind: edge.kind,
        direction: edge.direction,
        labelPoint: getRouteLabelPoint(route),
      })),
    [edgeRoutes],
  );
  const interaction = useDiagramCanvasInteractions({
    interactiveFeatures,
    contentBounds: bounds,
    nodes: nodeDescriptors,
    edges: edgeDescriptors,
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
  const markerId = `relationship-arrow-${markerPrefix}`;

  return (
    <DiagramFigure
      diagram="relationship-map"
      captionSlot="relationship-map-caption"
      caption={caption}
      className={className}
      {...props}
    >
      <DiagramCanvas
        diagram="relationship-map"
        ariaLabel={ariaLabel}
        interactive={Boolean(onNodeSelect || nodeActions)}
        canvasStyle={canvasStyle}
        svgClassName="block min-h-72 w-full min-w-160 text-foreground"
        interaction={interaction}
        settings={canvasSettings}
        scrollAreaProps={{ role: undefined, tabIndex: 0 }}
      >
        <DiagramArrowMarker id={markerId} />
        {positionedNodes.length ? (
          <>
            <g data-slot="relationship-map-edges">
              {edgeRoutes.map(({ edge, route }) => (
                <RelationshipMapEdgeShape
                  key={edge.id}
                  edge={edge}
                  markerId={markerId}
                  route={route}
                  highlightState={interaction.getEdgeHighlightState(edge.id)}
                  interactionProps={interaction.getEdgeInteractionProps(edge.id)}
                />
              ))}
            </g>
            <g data-slot="relationship-map-nodes">
              {positionedNodes.map((node) => (
                <DiagramSvgItemInteraction
                  key={node.id}
                  item={node}
                  slot="relationship-map-node"
                  idAttribute="data-node-id"
                  highlightClass={nodeHighlightClass}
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
                  <RelationshipMapNodeShape node={node} />
                  {node.summary ? (
                    <DiagramSvgToggleButton
                      slot="relationship-map-node-action"
                      ariaLabel={`Show ${getReactNodeAccessibleName(node.label, node.id)}`}
                      x={node.x + node.width - 52}
                      y={node.y + 8}
                      width={44}
                      onToggle={() => toggleGroup(node.summary!.groupId, false)}
                    >
                      Show
                    </DiagramSvgToggleButton>
                  ) : null}
                </DiagramSvgItemInteraction>
              ))}
            </g>
          </>
        ) : (
          <DiagramEmptyText bounds={bounds} slot="relationship-map-empty">
            {emptyMessage}
          </DiagramEmptyText>
        )}
      </DiagramCanvas>
    </DiagramFigure>
  );
}

function RelationshipMapEdgeShape({
  edge,
  markerId,
  route,
  highlightState,
  interactionProps,
}: {
  edge: RelationshipMapEdge;
  markerId: string;
  route: HullRoute;
  highlightState?: "active" | "related" | "dimmed";
  interactionProps?: React.SVGProps<SVGGElement>;
}) {
  const labelPoint = getRouteLabelPoint(route);

  return (
    <g
      data-diagram-edge="true"
      data-slot="relationship-map-edge"
      data-kind={edge.kind ?? "default"}
      data-highlight-state={highlightState}
      className="data-[highlight-state=dimmed]:[&>path]:opacity-25"
      {...interactionProps}
    >
      <path
        d={pointsToPath(route.points)}
        fill="none"
        strokeWidth="2"
        className={cn(edgeKindClasses[edge.kind ?? "default"])}
        {...getArrowMarkerProps(edge.direction, markerId)}
      />
      {edge.label && labelPoint ? (
        <foreignObject
          data-diagram-label="true"
          data-slot="relationship-map-edge-label"
          x={labelPoint.x + EDGE_LABEL_FRAME.x}
          y={labelPoint.y + EDGE_LABEL_FRAME.y}
          width={EDGE_LABEL_FRAME.width}
          height={EDGE_LABEL_FRAME.height}
        >
          <div className="mx-auto flex w-fit max-w-full rounded-md border bg-background px-2 py-1 text-center text-xs text-muted-foreground shadow-sm">
            {edge.label}
          </div>
        </foreignObject>
      ) : null}
    </g>
  );
}

function RelationshipMapNodeShape({ node }: { node: PositionedRelationshipMapNode }) {
  return (
    <foreignObject
      data-slot="relationship-map-node"
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
    >
      <div
        data-node-id={node.id}
        data-tone={node.tone ?? "default"}
        className={cn(
          "grid size-full content-start gap-1 rounded-md border p-3 text-sm shadow-sm",
          nodeToneClasses[node.tone ?? "default"],
        )}
      >
        {node.group ? (
          <div data-slot="relationship-map-node-group" className="text-xs text-muted-foreground">
            {node.group}
          </div>
        ) : null}
        <div data-slot="relationship-map-node-label" className="font-medium leading-5">
          {node.label}
        </div>
        {node.description ? (
          <div
            data-slot="relationship-map-node-description"
            className="line-clamp-2 text-xs leading-4 text-muted-foreground"
          >
            {node.description}
          </div>
        ) : null}
      </div>
    </foreignObject>
  );
}

function getEdgeLabelBounds(edge: RelationshipMapEdge) {
  return estimateEdgeLabelBounds([edge.label], EDGE_LABEL_FRAME);
}

function getPositionedNodes(
  nodes: readonly RelationshipMapNode[],
  autoLayoutColumns = Math.ceil(Math.sqrt(nodes.length || 1)),
) {
  const seen = new Set<string>();

  return nodes.reduce<PositionedRelationshipMapNode[]>((positioned, node, index) => {
    if (seen.has(node.id)) {
      return positioned;
    }

    seen.add(node.id);
    const width = node.width ?? DEFAULT_NODE_WIDTH;
    const height = node.height ?? DEFAULT_NODE_HEIGHT;
    const column = index % autoLayoutColumns;
    const row = Math.floor(index / autoLayoutColumns);

    positioned.push({
      ...node,
      width,
      height,
      x: node.x ?? column * (DEFAULT_NODE_WIDTH + AUTO_LAYOUT_GAP.x),
      y: node.y ?? row * (DEFAULT_NODE_HEIGHT + AUTO_LAYOUT_GAP.y),
    });

    return positioned;
  }, []);
}

function getRelationshipMapGroupProjection(
  nodes: readonly PositionedRelationshipMapNode[],
  collapsedGroupIds: ReadonlySet<string>,
) {
  const hiddenNodeToProxyId = new Map<string, string>();
  const summaryNodes: RenderRelationshipMapNode[] = [];
  const groups = new Map<string, PositionedRelationshipMapNode[]>();

  for (const node of nodes) {
    const groupId = getRelationshipMapNodeGroupId(node);

    if (groupId) {
      groups.set(groupId, [...(groups.get(groupId) ?? []), node]);
    }
  }

  for (const [groupId, groupNodes] of groups) {
    if (!collapsedGroupIds.has(groupId) || !groupNodes.length) {
      continue;
    }

    const bounds = getSpatialBounds(groupNodes);
    const width = Math.max(150, Math.min(220, bounds.width));
    const height = 82;
    const label = groupNodes[0]?.group ?? groupId;
    const summaryNode: RenderRelationshipMapNode = {
      id: `${GROUP_SUMMARY_PREFIX}${groupId}`,
      label,
      description: `${groupNodes.length} ${groupNodes.length === 1 ? "node" : "nodes"}`,
      group: "Collapsed group",
      groupId,
      tone: "muted",
      width,
      height,
      x: bounds.x + bounds.width / 2 - width / 2,
      y: bounds.y + bounds.height / 2 - height / 2,
      summary: { groupId, hiddenNodes: groupNodes },
    };

    summaryNodes.push(summaryNode);

    for (const node of groupNodes) {
      hiddenNodeToProxyId.set(node.id, summaryNode.id);
    }
  }

  return { hiddenNodeToProxyId, summaryNodes };
}

function getRelationshipMapNodeGroupId(node: RelationshipMapNode) {
  if (node.groupId) {
    return node.groupId;
  }

  return typeof node.group === "string" || typeof node.group === "number"
    ? String(node.group)
    : undefined;
}

export { RelationshipMap };
export type {
  RelationshipMapProps,
  RelationshipMapNode,
  RelationshipMapEdge,
  RelationshipMapEdgeKind,
  RelationshipMapDirection,
  RelationshipMapNodeAction,
  RelationshipMapPoint,
  RelationshipMapTone,
  PositionedRelationshipMapNode,
};
