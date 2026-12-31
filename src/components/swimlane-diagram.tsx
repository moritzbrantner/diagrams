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
import {
  clampFiniteNumber,
  DiagramSvgItemInteraction,
  getDiagramCanvasStyle,
  type DiagramItemAction,
  defaultEdgeToneClasses,
  defaultToneClasses,
  defaultSvgToneClasses,
  getReactNodeAccessibleName,
  getSpatialBounds,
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

export type SwimlaneDiagramOrientation = "horizontal" | "vertical";
export type SwimlaneDiagramStatus = "pending" | "active" | "done" | "blocked" | "warning";
export type SwimlaneDiagramConnectorKind =
  | "default"
  | "dependency"
  | "blocking"
  | "success"
  | "risk";

export type SwimlaneDiagramLane = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  tone?: DiagramTone;
};

export type SwimlaneDiagramStep = {
  id: string;
  laneId: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  status?: SwimlaneDiagramStatus;
  tone?: DiagramTone;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

export type SwimlaneDiagramConnector = {
  id: string;
  source: string;
  target: string;
  label?: React.ReactNode;
  kind?: SwimlaneDiagramConnectorKind;
  direction?: DiagramDirection;
  points?: readonly DiagramPoint[];
  waypoints?: readonly DiagramPoint[];
};

export type SwimlaneDiagramStepAction = DiagramItemAction<PositionedSwimlaneDiagramStep>;

export type SwimlaneDiagramProps = Omit<React.ComponentProps<"figure">, "children"> & {
  lanes: readonly SwimlaneDiagramLane[];
  steps?: readonly SwimlaneDiagramStep[];
  connectors?: readonly SwimlaneDiagramConnector[];
  orientation?: SwimlaneDiagramOrientation;
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  padding?: number;
  selectedStepId?: string | null;
  focusedStepId?: string | null;
  defaultFocusedStepId?: string | null;
  keyboardMode?: "nodes" | "none";
  getStepDisabled?: (step: PositionedSwimlaneDiagramStep) => boolean;
  renderStepSelection?: (step: PositionedSwimlaneDiagramStep) => React.ReactNode;
  stepActions?:
    | readonly SwimlaneDiagramStepAction[]
    | ((step: PositionedSwimlaneDiagramStep) => readonly SwimlaneDiagramStepAction[]);
  onStepSelect?: (step: PositionedSwimlaneDiagramStep) => void;
  onStepDeselect?: () => void;
  onFocusedStepIdChange?: (step: PositionedSwimlaneDiagramStep | null) => void;
  onStepActionSelect?: (
    action: SwimlaneDiagramStepAction,
    step: PositionedSwimlaneDiagramStep,
  ) => void;
  collapsedLaneIds?: readonly string[];
  defaultCollapsedLaneIds?: readonly string[];
  onCollapsedLaneIdsChange?: (
    laneIds: string[],
    lane: PositionedSwimlaneDiagramLane,
    collapsed: boolean,
  ) => void;
} & DiagramInteractiveProps<PositionedSwimlaneDiagramStep, SwimlaneDiagramConnector>;

type PositionedSwimlaneDiagramStep = SwimlaneDiagramStep &
  Required<Pick<SwimlaneDiagramStep, "x" | "y">> & {
    width: number;
    height: number;
  };

type PositionedSwimlaneDiagramLane = SwimlaneDiagramLane & {
  x: number;
  y: number;
  width: number;
  height: number;
};

type RenderSwimlaneDiagramStep = PositionedSwimlaneDiagramStep & {
  summary?: {
    lane: PositionedSwimlaneDiagramLane;
    hiddenSteps: readonly PositionedSwimlaneDiagramStep[];
  };
};

const STEP_WIDTH = 180;
const STEP_HEIGHT = 96;
const LANE_HEADER = 132;
const LANE_SIZE = 168;
const STEP_GAP = 72;
/** The `foreignObject` of a connector label, relative to its label point. */
const CONNECTOR_LABEL_FRAME = { x: -68, y: -22, width: 136, height: 32 } as const;
const LANE_SUMMARY_PREFIX = "__swimlane-diagram-lane-summary-";
const connectorTone: Record<SwimlaneDiagramConnectorKind, DiagramTone> = {
  default: "default",
  dependency: "accent",
  blocking: "danger",
  success: "success",
  risk: "warning",
};
const statusTone: Record<SwimlaneDiagramStatus, DiagramTone> = {
  pending: "muted",
  active: "accent",
  done: "success",
  blocked: "danger",
  warning: "warning",
};

function SwimlaneDiagram({
  lanes,
  steps = [],
  connectors = [],
  orientation = "horizontal",
  ariaLabel = "Swimlane diagram",
  caption,
  emptyMessage = "No swimlane steps.",
  padding = 32,
  selectedStepId,
  focusedStepId,
  defaultFocusedStepId,
  keyboardMode,
  getStepDisabled,
  renderStepSelection,
  stepActions,
  onStepSelect,
  onStepDeselect,
  onFocusedStepIdChange,
  onStepActionSelect,
  collapsedLaneIds,
  defaultCollapsedLaneIds,
  onCollapsedLaneIdsChange,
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
}: SwimlaneDiagramProps) {
  const markerPrefix = React.useId().replace(/:/g, "");
  const canvasSettings = useDiagramCanvasSettings();
  const laneIds = React.useMemo(() => new Set(lanes.map((lane) => lane.id)), [lanes]);
  const validSteps = steps.filter((step) => laneIds.has(step.laneId));
  const positionedLanes = React.useMemo(
    () => positionLanes(lanes, validSteps, orientation),
    [lanes, orientation, validSteps],
  );
  const laneMap = React.useMemo(
    () => new Map(positionedLanes.map((lane) => [lane.id, lane])),
    [positionedLanes],
  );
  const positionedSteps = React.useMemo(
    () => positionSteps(validSteps, laneMap, orientation),
    [laneMap, orientation, validSteps],
  );
  const [internalCollapsedLaneIds, setInternalCollapsedLaneIds] = useControlledSetState({
    value: collapsedLaneIds,
    defaultValue: defaultCollapsedLaneIds,
  });
  const laneProjection = React.useMemo(
    () => getSwimlaneLaneProjection(positionedLanes, positionedSteps, internalCollapsedLaneIds),
    [internalCollapsedLaneIds, positionedLanes, positionedSteps],
  );
  const renderSteps = React.useMemo<RenderSwimlaneDiagramStep[]>(
    () => [
      ...positionedSteps.filter((step) => !laneProjection.hiddenStepToProxyId.has(step.id)),
      ...laneProjection.summarySteps,
    ],
    [laneProjection.hiddenStepToProxyId, laneProjection.summarySteps, positionedSteps],
  );
  const stepMap = React.useMemo(
    () => new Map(renderSteps.map((step) => [step.id, step])),
    [renderSteps],
  );
  const validConnectors = connectors
    .map((connector) => ({
      ...connector,
      source: laneProjection.hiddenStepToProxyId.get(connector.source) ?? connector.source,
      target: laneProjection.hiddenStepToProxyId.get(connector.target) ?? connector.target,
    }))
    .filter((connector) => stepMap.has(connector.source) && stepMap.has(connector.target));
  const resolvedKeyboardMode = keyboardMode ?? (onStepSelect || stepActions ? "nodes" : "none");
  const focus = useDiagramItemFocus({
    items: renderSteps,
    enabled: resolvedKeyboardMode === "nodes",
    focusedId: focusedStepId,
    defaultFocusedId: defaultFocusedStepId,
    selectedId: selectedStepId,
    isItemDisabled: getStepDisabled,
    getNextItem: getNearestItemForKey,
    onFocusedItemChange: onFocusedStepIdChange,
    onSelect: onStepSelect,
    onDeselect: onStepDeselect,
  });
  const toggleLane = React.useCallback(
    (lane: PositionedSwimlaneDiagramLane, collapsed: boolean) => {
      const nextLaneIds = withToggledId(internalCollapsedLaneIds, lane.id, collapsed);

      setInternalCollapsedLaneIds(nextLaneIds);
      onCollapsedLaneIdsChange?.(nextLaneIds, lane, collapsed);
    },
    [internalCollapsedLaneIds, onCollapsedLaneIdsChange, setInternalCollapsedLaneIds],
  );
  const connectorRoutes = routeDiagramEdges(
    validConnectors,
    stepMap,
    renderSteps,
    getConnectorLabelBounds,
  );
  const routePoints = connectorRoutes.flatMap(({ route }) => route.points);
  const bounds = getSpatialBounds([...positionedLanes, ...renderSteps], routePoints);
  const canvasStyle = getDiagramCanvasStyle(bounds, {
    minHeight: 320,
    minWidth: 640,
    padding,
  });
  const interaction = useDiagramCanvasInteractions({
    interactiveFeatures,
    contentBounds: bounds,
    nodes: renderSteps.map((step) => ({
      id: step.id,
      item: step,
      label: step.label,
      bounds: { x: step.x, y: step.y, width: step.width, height: step.height },
    })),
    edges: connectorRoutes.map(({ edge: connector, route }) => ({
      id: connector.id,
      item: connector,
      sourceId: connector.source,
      targetId: connector.target,
      label: connector.label,
      kind: connector.kind,
      direction: connector.direction,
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
  const markerId = `swimlane-diagram-arrow-${markerPrefix}`;

  return (
    <DiagramFigure
      diagram="swimlane-diagram"
      data-orientation={orientation}
      caption={caption}
      className={className}
      {...props}
    >
      <DiagramCanvas
        diagram="swimlane-diagram"
        ariaLabel={ariaLabel}
        interactive={Boolean(
          onStepSelect ||
          stepActions ||
          onCollapsedLaneIdsChange ||
          collapsedLaneIds ||
          defaultCollapsedLaneIds,
        )}
        canvasStyle={canvasStyle}
        interaction={interaction}
        settings={canvasSettings}
      >
        <DiagramArrowMarker id={markerId} />
        {positionedLanes.length && renderSteps.length ? (
          <>
            <g data-slot="swimlane-diagram-lanes">
              {positionedLanes.map((lane) => (
                <g key={lane.id} data-slot="swimlane-diagram-lane" data-tone={lane.tone ?? "muted"}>
                  <rect
                    x={lane.x}
                    y={lane.y}
                    width={lane.width}
                    height={lane.height}
                    rx={8}
                    strokeWidth={1.5}
                    className={defaultSvgToneClasses[lane.tone ?? "muted"]}
                  />
                  <foreignObject
                    x={lane.x + 12}
                    y={lane.y + 12}
                    width={orientation === "horizontal" ? LANE_HEADER - 24 : lane.width - 24}
                    height={72}
                  >
                    <div className="grid gap-1 text-sm">
                      <div className="font-medium leading-5">{lane.label}</div>
                      {lane.description ? (
                        <div className="text-xs text-muted-foreground">{lane.description}</div>
                      ) : null}
                    </div>
                  </foreignObject>
                  {onCollapsedLaneIdsChange || collapsedLaneIds || defaultCollapsedLaneIds ? (
                    <DiagramSvgToggleButton
                      slot="swimlane-diagram-lane-action"
                      ariaLabel={`${internalCollapsedLaneIds.has(lane.id) ? "Show" : "Hide"} ${getReactNodeAccessibleName(lane.label, lane.id)}`}
                      x={lane.x + lane.width - 64}
                      y={lane.y + 12}
                      width={56}
                      onToggle={() => toggleLane(lane, !internalCollapsedLaneIds.has(lane.id))}
                    >
                      {internalCollapsedLaneIds.has(lane.id) ? "Show" : "Hide"}
                    </DiagramSvgToggleButton>
                  ) : null}
                </g>
              ))}
            </g>
            <g data-slot="swimlane-diagram-connectors">
              {connectorRoutes.map(({ edge: connector, route }) => (
                <SwimlaneConnectorShape
                  key={connector.id}
                  connector={connector}
                  markerId={markerId}
                  route={route}
                  highlightState={interaction.getEdgeHighlightState(connector.id)}
                  interactionProps={interaction.getEdgeInteractionProps(connector.id)}
                />
              ))}
            </g>
            <g data-slot="swimlane-diagram-steps">
              {renderSteps.map((step) => (
                <DiagramSvgItemInteraction
                  key={step.id}
                  item={step}
                  slot="swimlane-diagram-step"
                  selected={selectedStepId === step.id}
                  focused={focus.effectiveFocusedId === step.id}
                  disabled={Boolean(getStepDisabled?.(step))}
                  keyboardMode={resolvedKeyboardMode}
                  actions={
                    typeof stepActions === "function" ? stepActions(step) : (stepActions ?? [])
                  }
                  renderSelection={renderStepSelection}
                  onSelect={onStepSelect}
                  onFocus={focus.handleItemFocus}
                  onKeyDown={focus.handleItemKeyDown}
                  onActionSelect={onStepActionSelect}
                  setItemRef={(stepId, element) => {
                    focus.setItemElement(stepId, element);
                    interaction.setNodeElement(stepId, element);
                  }}
                  highlightState={interaction.getNodeHighlightState(step.id)}
                  interactionProps={interaction.getNodeInteractionProps(step.id)}
                >
                  <SwimlaneStepShape step={step} />
                  {step.summary ? (
                    <DiagramSvgToggleButton
                      slot="swimlane-diagram-step-action"
                      ariaLabel={`Show ${getReactNodeAccessibleName(step.summary.lane.label, step.summary.lane.id)}`}
                      x={step.x + step.width - 52}
                      y={step.y + 8}
                      width={44}
                      onToggle={() => toggleLane(step.summary!.lane, false)}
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

function SwimlaneConnectorShape({
  connector,
  markerId,
  route,
  highlightState,
  interactionProps,
}: {
  connector: SwimlaneDiagramConnector;
  markerId: string;
  route: HullRoute;
  highlightState?: "active" | "related" | "dimmed";
  interactionProps?: React.SVGProps<SVGGElement>;
}) {
  const points = route.points;
  const labelPoint = getRouteLabelPoint(route);

  return (
    <g
      data-diagram-edge="true"
      data-slot="swimlane-diagram-connector"
      data-kind={connector.kind ?? "default"}
      data-highlight-state={highlightState}
      className="data-[highlight-state=dimmed]:[&>path]:opacity-25"
      {...interactionProps}
    >
      <path
        d={pointsToPath(points)}
        fill="none"
        strokeWidth={2}
        className={defaultEdgeToneClasses[connectorTone[connector.kind ?? "default"]]}
        {...getArrowMarkerProps(connector.direction, markerId)}
      />
      {connector.label && labelPoint ? (
        <foreignObject
          data-diagram-label="true"
          x={labelPoint.x + CONNECTOR_LABEL_FRAME.x}
          y={labelPoint.y + CONNECTOR_LABEL_FRAME.y}
          width={CONNECTOR_LABEL_FRAME.width}
          height={CONNECTOR_LABEL_FRAME.height}
        >
          <div className="mx-auto flex w-fit max-w-full rounded-md border bg-background px-2 py-1 text-center text-xs text-muted-foreground shadow-sm">
            {connector.label}
          </div>
        </foreignObject>
      ) : null}
    </g>
  );
}

function SwimlaneStepShape({ step }: { step: RenderSwimlaneDiagramStep }) {
  const tone = step.tone ?? (step.status ? statusTone[step.status] : "default");

  return (
    <foreignObject
      data-slot="swimlane-diagram-step"
      x={step.x}
      y={step.y}
      width={step.width}
      height={step.height}
    >
      <div
        data-step-id={step.id}
        data-status={step.status}
        data-tone={tone}
        className={cn(
          "grid size-full content-start gap-1 rounded-md border p-3 text-sm shadow-sm",
          defaultToneClasses[tone],
        )}
      >
        <div className="font-medium leading-5">{step.label}</div>
        {step.summary ? (
          <div className="line-clamp-2 text-xs leading-4 text-muted-foreground">
            {step.summary.hiddenSteps.length} steps hidden
          </div>
        ) : step.description ? (
          <div className="line-clamp-2 text-xs leading-4 text-muted-foreground">
            {step.description}
          </div>
        ) : null}
        {step.meta ? (
          <div className="mt-auto text-xs text-muted-foreground">{step.meta}</div>
        ) : null}
      </div>
    </foreignObject>
  );
}

function getSwimlaneLaneProjection(
  lanes: readonly PositionedSwimlaneDiagramLane[],
  steps: readonly PositionedSwimlaneDiagramStep[],
  collapsedLaneIds: ReadonlySet<string>,
) {
  const hiddenStepToProxyId = new Map<string, string>();
  const summarySteps: RenderSwimlaneDiagramStep[] = [];

  for (const lane of lanes) {
    if (!collapsedLaneIds.has(lane.id)) {
      continue;
    }

    const laneSteps = steps.filter((step) => step.laneId === lane.id);
    if (!laneSteps.length) {
      continue;
    }

    const summaryStep: RenderSwimlaneDiagramStep = {
      id: `${LANE_SUMMARY_PREFIX}${lane.id}`,
      laneId: lane.id,
      label: lane.label,
      description: `${laneSteps.length} ${laneSteps.length === 1 ? "step" : "steps"}`,
      tone: lane.tone ?? "muted",
      x: lane.x + lane.width / 2 - STEP_WIDTH / 2,
      y: lane.y + lane.height / 2 - STEP_HEIGHT / 2,
      width: STEP_WIDTH,
      height: STEP_HEIGHT,
      summary: { lane, hiddenSteps: laneSteps },
    };

    summarySteps.push(summaryStep);

    for (const step of laneSteps) {
      hiddenStepToProxyId.set(step.id, summaryStep.id);
    }
  }

  return { hiddenStepToProxyId, summarySteps };
}

function getConnectorLabelBounds(connector: SwimlaneDiagramConnector) {
  return estimateEdgeLabelBounds([connector.label], CONNECTOR_LABEL_FRAME);
}

function positionLanes(
  lanes: readonly SwimlaneDiagramLane[],
  steps: readonly SwimlaneDiagramStep[],
  orientation: SwimlaneDiagramOrientation,
): PositionedSwimlaneDiagramLane[] {
  const maxLaneItems = Math.max(
    1,
    ...lanes.map((lane) => steps.filter((step) => step.laneId === lane.id).length),
  );
  const length = LANE_HEADER + maxLaneItems * (STEP_WIDTH + STEP_GAP);

  return lanes.map((lane, index) =>
    orientation === "horizontal"
      ? {
          ...lane,
          x: 0,
          y: index * LANE_SIZE,
          width: Math.max(520, length),
          height: LANE_SIZE - 16,
        }
      : {
          ...lane,
          x: index * (STEP_WIDTH + STEP_GAP),
          y: 0,
          width: STEP_WIDTH + 40,
          height: Math.max(420, LANE_HEADER + maxLaneItems * (STEP_HEIGHT + STEP_GAP)),
        },
  );
}

function positionSteps(
  steps: readonly SwimlaneDiagramStep[],
  laneMap: Map<string, PositionedSwimlaneDiagramLane>,
  orientation: SwimlaneDiagramOrientation,
): PositionedSwimlaneDiagramStep[] {
  const laneCounts = new Map<string, number>();

  return steps.map((step) => {
    const lane = laneMap.get(step.laneId);
    const count = laneCounts.get(step.laneId) ?? 0;
    laneCounts.set(step.laneId, count + 1);

    const fallback =
      lane && orientation === "horizontal"
        ? { x: lane.x + LANE_HEADER + count * (STEP_WIDTH + STEP_GAP), y: lane.y + 36 }
        : {
            x: (lane?.x ?? 0) + 20,
            y: (lane?.y ?? 0) + LANE_HEADER + count * (STEP_HEIGHT + STEP_GAP),
          };

    return {
      ...step,
      x: clampFiniteNumber(step.x, fallback.x),
      y: clampFiniteNumber(step.y, fallback.y),
      width: Math.max(120, clampFiniteNumber(step.width, STEP_WIDTH)),
      height: Math.max(72, clampFiniteNumber(step.height, STEP_HEIGHT)),
    };
  });
}

export { SwimlaneDiagram };
export type {
  DiagramDirection as SwimlaneDiagramDirection,
  DiagramPoint as SwimlaneDiagramPoint,
  DiagramTone as SwimlaneDiagramTone,
  PositionedSwimlaneDiagramLane,
  PositionedSwimlaneDiagramStep,
};
