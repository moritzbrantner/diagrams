"use client";

import { cn } from "@moritzbrantner/ui";
import {
  CircleUserRoundIcon,
  CloudIcon,
  DatabaseIcon,
  HardDriveIcon,
  NetworkIcon,
  RadioTowerIcon,
  ServerIcon,
} from "lucide-react";
import * as React from "react";

import { DiagramArrowMarker, getArrowMarkerProps } from "./diagram-arrow-marker";
import { DiagramCanvas, DiagramEmptyText, DiagramFigure } from "./diagram-canvas-frame";
import {
  estimateEdgeLabelBounds,
  getRouteLabelPoint,
  routeDiagramEdges,
} from "./diagram-edge-routes";
import { DiagramSvgToggleButton } from "./diagram-item-buttons";
import {
  AUTO_LAYOUT_GAP_X,
  clampFiniteNumber,
  DiagramSvgItemInteraction,
  getDiagramCanvasStyle,
  type DiagramItemAction,
  defaultEdgeToneClasses,
  defaultToneClasses,
  defaultSvgToneClasses,
  getAutoGridPosition,
  getReactNodeAccessibleName,
  getSpatialBounds,
  isActivationKey,
  pointsToPath,
  useDiagramCanvasInteractions,
  useDiagramCanvasSettings,
  useControlledSetState,
  type DiagramDirection,
  type DiagramInteractiveProps,
  type HullRoute,
  type DiagramPoint,
  type DiagramTone,
} from "./diagram-utils";
import { getNearestItemForKey, useDiagramItemFocus } from "./use-diagram-item-focus";
import { withToggledId } from "./with-toggled-id";

export type ArchitectureDiagramBoundary = {
  id: string;
  label: React.ReactNode;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  tone?: DiagramTone;
};

export type ArchitectureDiagramNodeKind =
  | "service"
  | "database"
  | "queue"
  | "cache"
  | "external"
  | "user"
  | "gateway";

export type ArchitectureDiagramNode = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  kind?: ArchitectureDiagramNodeKind;
  boundaryId?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  tone?: DiagramTone;
};

export type ArchitectureDiagramConnectionKind = "sync" | "async" | "data" | "control" | "risk";

export type ArchitectureDiagramConnection = {
  id: string;
  source: string;
  target: string;
  label?: React.ReactNode;
  protocol?: React.ReactNode;
  kind?: ArchitectureDiagramConnectionKind;
  direction?: DiagramDirection;
  points?: readonly DiagramPoint[];
  waypoints?: readonly DiagramPoint[];
};

export type ArchitectureDiagramNodeAction = DiagramItemAction<PositionedArchitectureDiagramNode>;

export type ArchitectureDiagramProps = Omit<React.ComponentProps<"figure">, "children"> & {
  nodes: readonly ArchitectureDiagramNode[];
  connections?: readonly ArchitectureDiagramConnection[];
  boundaries?: readonly ArchitectureDiagramBoundary[];
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  padding?: number;
  autoLayoutColumns?: number;
  selectedNodeId?: string | null;
  focusedNodeId?: string | null;
  defaultFocusedNodeId?: string | null;
  keyboardMode?: "nodes" | "none";
  getNodeDisabled?: (node: PositionedArchitectureDiagramNode) => boolean;
  renderNodeSelection?: (node: PositionedArchitectureDiagramNode) => React.ReactNode;
  nodeActions?:
    | readonly ArchitectureDiagramNodeAction[]
    | ((node: PositionedArchitectureDiagramNode) => readonly ArchitectureDiagramNodeAction[]);
  onNodeSelect?: (node: PositionedArchitectureDiagramNode) => void;
  onNodeDeselect?: () => void;
  onFocusedNodeIdChange?: (node: PositionedArchitectureDiagramNode | null) => void;
  onNodeActionSelect?: (
    action: ArchitectureDiagramNodeAction,
    node: PositionedArchitectureDiagramNode,
  ) => void;
  selectedBoundaryId?: string | null;
  onBoundarySelect?: (boundary: PositionedArchitectureDiagramBoundary) => void;
  collapsedBoundaryIds?: readonly string[];
  defaultCollapsedBoundaryIds?: readonly string[];
  onCollapsedBoundaryIdsChange?: (
    boundaryIds: string[],
    boundary: ArchitectureDiagramBoundary,
    collapsed: boolean,
  ) => void;
} & DiagramInteractiveProps<PositionedArchitectureDiagramNode, ArchitectureDiagramConnection>;

type PositionedArchitectureDiagramNode = ArchitectureDiagramNode &
  Required<Pick<ArchitectureDiagramNode, "x" | "y">> & {
    width: number;
    height: number;
  };

type RenderArchitectureDiagramNode = PositionedArchitectureDiagramNode & {
  summary?: {
    boundary: ArchitectureDiagramBoundary;
    hiddenNodes: readonly PositionedArchitectureDiagramNode[];
  };
};

type PositionedArchitectureDiagramBoundary = ArchitectureDiagramBoundary &
  Required<Pick<ArchitectureDiagramBoundary, "x" | "y" | "width" | "height">>;

const DEFAULT_NODE_WIDTH = 188;
const DEFAULT_NODE_HEIGHT = 104;
/** The `foreignObject` of a connection label, relative to its label point. */
const CONNECTION_LABEL_FRAME = { x: -74, y: -26, width: 148, height: 40 } as const;
const BOUNDARY_SUMMARY_PREFIX = "__architecture-diagram-boundary-summary-";
const connectionTone: Record<ArchitectureDiagramConnectionKind, DiagramTone> = {
  sync: "accent",
  async: "success",
  data: "default",
  control: "warning",
  risk: "danger",
};
const iconByKind: Record<
  ArchitectureDiagramNodeKind,
  React.ComponentType<{ className?: string }>
> = {
  service: ServerIcon,
  database: DatabaseIcon,
  queue: RadioTowerIcon,
  cache: HardDriveIcon,
  external: CloudIcon,
  user: CircleUserRoundIcon,
  gateway: NetworkIcon,
};

function ArchitectureDiagram({
  nodes,
  connections = [],
  boundaries = [],
  ariaLabel = "Architecture diagram",
  caption,
  emptyMessage = "No architecture nodes.",
  padding = 32,
  autoLayoutColumns = 3,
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
  selectedBoundaryId,
  onBoundarySelect,
  collapsedBoundaryIds,
  defaultCollapsedBoundaryIds,
  onCollapsedBoundaryIdsChange,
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
}: ArchitectureDiagramProps) {
  const markerPrefix = React.useId().replace(/:/g, "");
  const canvasSettings = useDiagramCanvasSettings();
  const originalPositionedNodes = React.useMemo(
    () => positionNodes(nodes, autoLayoutColumns),
    [autoLayoutColumns, nodes],
  );
  const positionedBoundaries = React.useMemo(
    () => positionBoundaries(boundaries, originalPositionedNodes),
    [boundaries, originalPositionedNodes],
  );
  const [internalCollapsedBoundaryIds, setInternalCollapsedBoundaryIds] = useControlledSetState({
    value: collapsedBoundaryIds,
    defaultValue: defaultCollapsedBoundaryIds,
  });
  const boundaryProjection = React.useMemo(
    () =>
      getArchitectureBoundaryProjection(
        positionedBoundaries,
        originalPositionedNodes,
        internalCollapsedBoundaryIds,
      ),
    [internalCollapsedBoundaryIds, originalPositionedNodes, positionedBoundaries],
  );
  const positionedNodes = React.useMemo<RenderArchitectureDiagramNode[]>(
    () => [
      ...originalPositionedNodes.filter(
        (node) => !boundaryProjection.hiddenNodeToProxyId.has(node.id),
      ),
      ...boundaryProjection.summaryNodes,
    ],
    [
      boundaryProjection.hiddenNodeToProxyId,
      boundaryProjection.summaryNodes,
      originalPositionedNodes,
    ],
  );
  const nodeMap = React.useMemo(
    () => new Map(positionedNodes.map((node) => [node.id, node])),
    [positionedNodes],
  );
  const validConnections = connections
    .map((connection) => ({
      ...connection,
      source: boundaryProjection.hiddenNodeToProxyId.get(connection.source) ?? connection.source,
      target: boundaryProjection.hiddenNodeToProxyId.get(connection.target) ?? connection.target,
    }))
    .filter((connection) => nodeMap.has(connection.source) && nodeMap.has(connection.target));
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
  const toggleBoundary = React.useCallback(
    (boundary: ArchitectureDiagramBoundary, collapsed: boolean) => {
      const nextBoundaryIds = withToggledId(internalCollapsedBoundaryIds, boundary.id, collapsed);

      setInternalCollapsedBoundaryIds(nextBoundaryIds);
      onCollapsedBoundaryIdsChange?.(nextBoundaryIds, boundary, collapsed);
    },
    [internalCollapsedBoundaryIds, onCollapsedBoundaryIdsChange, setInternalCollapsedBoundaryIds],
  );
  const connectionRoutes = routeDiagramEdges(
    validConnections,
    nodeMap,
    positionedNodes,
    getConnectionLabelBounds,
  );
  const routePoints = connectionRoutes.flatMap(({ route }) => route.points);
  const bounds = getSpatialBounds(
    [...boundaryProjection.expandedBoundaries, ...positionedNodes],
    routePoints,
  );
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
    edges: connectionRoutes.map(({ edge: connection, route }) => ({
      id: connection.id,
      item: connection,
      sourceId: connection.source,
      targetId: connection.target,
      label: connection.label ?? connection.protocol,
      kind: connection.kind,
      direction: connection.direction,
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
  const markerId = `architecture-diagram-arrow-${markerPrefix}`;

  return (
    <DiagramFigure
      diagram="architecture-diagram"
      caption={caption}
      className={className}
      {...props}
    >
      <DiagramCanvas
        diagram="architecture-diagram"
        ariaLabel={ariaLabel}
        interactive={Boolean(onNodeSelect || nodeActions || onBoundarySelect)}
        canvasStyle={canvasStyle}
        interaction={interaction}
        settings={canvasSettings}
      >
        <DiagramArrowMarker id={markerId} />
        {positionedNodes.length ? (
          <>
            <g data-slot="architecture-diagram-boundaries">
              {boundaryProjection.expandedBoundaries.map((boundary) => (
                <g
                  key={boundary.id}
                  data-slot="architecture-diagram-boundary"
                  data-tone={boundary.tone ?? "muted"}
                  data-selected={selectedBoundaryId === boundary.id ? "true" : undefined}
                  role={onBoundarySelect ? "button" : undefined}
                  aria-label={
                    onBoundarySelect
                      ? getReactNodeAccessibleName(boundary.label, boundary.id)
                      : undefined
                  }
                  tabIndex={onBoundarySelect ? 0 : undefined}
                  className={onBoundarySelect ? "cursor-pointer outline-none" : undefined}
                  onClick={onBoundarySelect ? () => onBoundarySelect(boundary) : undefined}
                  onKeyDown={
                    onBoundarySelect
                      ? (event) => {
                          if (isActivationKey(event)) {
                            event.preventDefault();
                            onBoundarySelect(boundary);
                          }
                        }
                      : undefined
                  }
                >
                  <rect
                    x={boundary.x}
                    y={boundary.y}
                    width={boundary.width}
                    height={boundary.height}
                    rx={8}
                    strokeWidth={1.5}
                    className={defaultSvgToneClasses[boundary.tone ?? "muted"]}
                  />
                  <text
                    x={boundary.x + 14}
                    y={boundary.y + 24}
                    className="fill-muted-foreground text-xs font-medium"
                  >
                    {boundary.label}
                  </text>
                  {onCollapsedBoundaryIdsChange ||
                  collapsedBoundaryIds ||
                  defaultCollapsedBoundaryIds ? (
                    <DiagramSvgToggleButton
                      slot="architecture-diagram-boundary-action"
                      ariaLabel={`Hide ${getReactNodeAccessibleName(boundary.label, boundary.id)}`}
                      x={boundary.x + boundary.width - 64}
                      y={boundary.y + 8}
                      width={56}
                      onToggle={() => toggleBoundary(boundary, true)}
                    >
                      Hide
                    </DiagramSvgToggleButton>
                  ) : null}
                </g>
              ))}
            </g>
            <g data-slot="architecture-diagram-connections">
              {connectionRoutes.map(({ edge: connection, route }) => (
                <ArchitectureConnectionShape
                  key={connection.id}
                  connection={connection}
                  markerId={markerId}
                  route={route}
                  highlightState={interaction.getEdgeHighlightState(connection.id)}
                  interactionProps={interaction.getEdgeInteractionProps(connection.id)}
                />
              ))}
            </g>
            <g data-slot="architecture-diagram-nodes">
              {positionedNodes.map((node) => (
                <DiagramSvgItemInteraction
                  key={node.id}
                  item={node}
                  slot="architecture-diagram-node"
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
                  <ArchitectureNodeShape node={node} />
                  {node.summary ? (
                    <DiagramSvgToggleButton
                      slot="architecture-diagram-node-action"
                      ariaLabel={`Show ${getReactNodeAccessibleName(node.label, node.id)}`}
                      x={node.x + node.width - 52}
                      y={node.y + 8}
                      width={44}
                      onToggle={() => toggleBoundary(node.summary!.boundary, false)}
                    >
                      Show
                    </DiagramSvgToggleButton>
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

function ArchitectureConnectionShape({
  connection,
  markerId,
  route,
  highlightState,
  interactionProps,
}: {
  connection: ArchitectureDiagramConnection;
  markerId: string;
  route: HullRoute;
  highlightState?: "active" | "related" | "dimmed";
  interactionProps?: React.SVGProps<SVGGElement>;
}) {
  const points = route.points;
  const labelPoint = getRouteLabelPoint(route);
  const tone = connectionTone[connection.kind ?? "sync"];

  return (
    <g
      data-diagram-edge="true"
      data-slot="architecture-diagram-connection"
      data-kind={connection.kind ?? "sync"}
      data-highlight-state={highlightState}
      className="data-[highlight-state=dimmed]:[&>path]:opacity-25"
      {...interactionProps}
    >
      <path
        d={pointsToPath(points)}
        fill="none"
        strokeWidth={2}
        strokeDasharray={connection.kind === "async" ? "6 6" : undefined}
        className={defaultEdgeToneClasses[tone]}
        {...getArrowMarkerProps(connection.direction, markerId)}
      />
      {(connection.label || connection.protocol) && labelPoint ? (
        <foreignObject
          data-diagram-label="true"
          x={labelPoint.x + CONNECTION_LABEL_FRAME.x}
          y={labelPoint.y + CONNECTION_LABEL_FRAME.y}
          width={CONNECTION_LABEL_FRAME.width}
          height={CONNECTION_LABEL_FRAME.height}
        >
          <div
            data-slot="architecture-diagram-connection-label"
            className="mx-auto grid w-fit max-w-full rounded-md border bg-background px-2 py-1 text-center text-xs text-muted-foreground shadow-sm"
          >
            {connection.label ? <span>{connection.label}</span> : null}
            {connection.protocol ? <span>{connection.protocol}</span> : null}
          </div>
        </foreignObject>
      ) : null}
    </g>
  );
}

function ArchitectureNodeShape({ node }: { node: PositionedArchitectureDiagramNode }) {
  const kind = node.kind ?? "service";
  const Icon = iconByKind[kind];

  return (
    <foreignObject
      data-slot="architecture-diagram-node"
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
    >
      <div
        data-node-id={node.id}
        data-kind={kind}
        data-tone={node.tone ?? "default"}
        className={cn(
          "grid size-full content-start gap-2 rounded-md border p-3 text-sm shadow-sm",
          defaultToneClasses[node.tone ?? "default"],
        )}
      >
        <div className="flex min-w-0 items-start gap-2">
          <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <div className="font-medium leading-5">{node.label}</div>
            <div className="text-xs capitalize text-muted-foreground">{kind}</div>
          </div>
        </div>
        {node.description ? (
          <div className="line-clamp-2 text-xs leading-4 text-muted-foreground">
            {node.description}
          </div>
        ) : null}
      </div>
    </foreignObject>
  );
}

function getArchitectureBoundaryProjection(
  boundaries: readonly PositionedArchitectureDiagramBoundary[],
  nodes: readonly PositionedArchitectureDiagramNode[],
  collapsedBoundaryIds: ReadonlySet<string>,
) {
  const hiddenNodeToProxyId = new Map<string, string>();
  const summaryNodes: RenderArchitectureDiagramNode[] = [];
  const expandedBoundaries: PositionedArchitectureDiagramBoundary[] = [];

  for (const boundary of boundaries) {
    const boundaryNodes = nodes.filter((node) => node.boundaryId === boundary.id);

    if (!collapsedBoundaryIds.has(boundary.id)) {
      expandedBoundaries.push(boundary);
      continue;
    }

    const summaryNode: RenderArchitectureDiagramNode = {
      id: `${BOUNDARY_SUMMARY_PREFIX}${boundary.id}`,
      label: boundary.label,
      description: `${boundaryNodes.length} ${boundaryNodes.length === 1 ? "node" : "nodes"}`,
      kind: "gateway",
      boundaryId: boundary.id,
      tone: boundary.tone ?? "muted",
      x: boundary.x + boundary.width / 2 - 84,
      y: boundary.y + boundary.height / 2 - 42,
      width: 168,
      height: 84,
      summary: { boundary, hiddenNodes: boundaryNodes },
    };

    summaryNodes.push(summaryNode);

    for (const node of boundaryNodes) {
      hiddenNodeToProxyId.set(node.id, summaryNode.id);
    }
  }

  return { expandedBoundaries, hiddenNodeToProxyId, summaryNodes };
}

function getConnectionLabelBounds(connection: ArchitectureDiagramConnection) {
  return estimateEdgeLabelBounds([connection.label, connection.protocol], CONNECTION_LABEL_FRAME);
}

function positionNodes(
  nodes: readonly ArchitectureDiagramNode[],
  columns: number,
): PositionedArchitectureDiagramNode[] {
  return nodes.map((node, index) => {
    const fallback = getAutoGridPosition(
      index,
      columns,
      { x: AUTO_LAYOUT_GAP_X, y: 84 },
      { width: DEFAULT_NODE_WIDTH, height: DEFAULT_NODE_HEIGHT },
    );

    return {
      ...node,
      x: clampFiniteNumber(node.x, fallback.x),
      y: clampFiniteNumber(node.y, fallback.y),
      width: Math.max(128, clampFiniteNumber(node.width, DEFAULT_NODE_WIDTH)),
      height: Math.max(80, clampFiniteNumber(node.height, DEFAULT_NODE_HEIGHT)),
    };
  });
}

function positionBoundaries(
  boundaries: readonly ArchitectureDiagramBoundary[],
  nodes: readonly PositionedArchitectureDiagramNode[],
): PositionedArchitectureDiagramBoundary[] {
  return boundaries.map((boundary, index) => {
    const childNodes = nodes.filter((node) => node.boundaryId === boundary.id);
    const fallback = getSpatialBounds(childNodes, [], {
      x: index * 280,
      y: 0,
      width: 256,
      height: 220,
    });

    return {
      ...boundary,
      x: clampFiniteNumber(boundary.x, fallback.x - 24),
      y: clampFiniteNumber(boundary.y, fallback.y - 44),
      width: Math.max(180, clampFiniteNumber(boundary.width, fallback.width + 48)),
      height: Math.max(140, clampFiniteNumber(boundary.height, fallback.height + 68)),
    };
  });
}

export { ArchitectureDiagram };
export type {
  DiagramDirection as ArchitectureDiagramDirection,
  DiagramPoint as ArchitectureDiagramPoint,
  DiagramTone as ArchitectureDiagramTone,
  PositionedArchitectureDiagramBoundary,
  PositionedArchitectureDiagramNode,
};
