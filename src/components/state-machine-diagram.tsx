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
import {
  AUTO_LAYOUT_GAP_X,
  clampFiniteNumber,
  DiagramSvgItemInteraction,
  getDiagramCanvasStyle,
  type DiagramItemAction,
  defaultEdgeToneClasses,
  defaultToneClasses,
  getAutoGridPosition,
  getReactNodeAccessibleName,
  getSpatialBounds,
  isActivationKey,
  pointsToPath,
  useDiagramCanvasInteractions,
  useDiagramCanvasSettings,
  type DiagramDirection,
  type DiagramInteractiveProps,
  type HullRoute,
  type DiagramPoint,
  type DiagramTone,
} from "./diagram-utils";
import { getNearestItemForKey, useDiagramItemFocus } from "./use-diagram-item-focus";

export type StateMachineStateKind = "initial" | "state" | "final" | "choice" | "parallel";

export type StateMachineState = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  kind?: StateMachineStateKind;
  activities?: readonly React.ReactNode[];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  tone?: DiagramTone;
};

export type StateMachineTransitionKind = "transition" | "internal" | "timeout" | "error";

export type StateMachineTransition = {
  id: string;
  source: string;
  target: string;
  event?: React.ReactNode;
  guard?: React.ReactNode;
  action?: React.ReactNode;
  kind?: StateMachineTransitionKind;
  direction?: DiagramDirection;
  points?: readonly DiagramPoint[];
  waypoints?: readonly DiagramPoint[];
};

export type StateMachineStateAction = DiagramItemAction<PositionedStateMachineState>;

export type StateMachineDiagramProps = Omit<React.ComponentProps<"figure">, "children"> & {
  states: readonly StateMachineState[];
  transitions?: readonly StateMachineTransition[];
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  padding?: number;
  autoLayoutColumns?: number;
  selectedStateId?: string | null;
  focusedStateId?: string | null;
  defaultFocusedStateId?: string | null;
  keyboardMode?: "nodes" | "none";
  getStateDisabled?: (state: PositionedStateMachineState) => boolean;
  renderStateSelection?: (state: PositionedStateMachineState) => React.ReactNode;
  stateActions?:
    | readonly StateMachineStateAction[]
    | ((state: PositionedStateMachineState) => readonly StateMachineStateAction[]);
  onStateSelect?: (state: PositionedStateMachineState) => void;
  onStateDeselect?: () => void;
  onFocusedStateIdChange?: (state: PositionedStateMachineState | null) => void;
  onStateActionSelect?: (
    action: StateMachineStateAction,
    state: PositionedStateMachineState,
  ) => void;
  selectedTransitionId?: string | null;
  onTransitionSelect?: (transition: StateMachineTransition) => void;
} & DiagramInteractiveProps<PositionedStateMachineState, StateMachineTransition>;

type PositionedStateMachineState = StateMachineState &
  Required<Pick<StateMachineState, "x" | "y">> & {
    width: number;
    height: number;
  };

const STATE_WIDTH = 188;
const STATE_HEIGHT = 96;
/** The `foreignObject` of a transition label, relative to its label point. */
const TRANSITION_LABEL_FRAME = { x: -82, y: -30, width: 164, height: 52 } as const;
const transitionTone: Record<StateMachineTransitionKind, DiagramTone> = {
  transition: "default",
  internal: "muted",
  timeout: "warning",
  error: "danger",
};

function StateMachineDiagram({
  states,
  transitions = [],
  ariaLabel = "State machine diagram",
  caption,
  emptyMessage = "No states to display.",
  padding = 32,
  autoLayoutColumns = 3,
  selectedStateId,
  focusedStateId,
  defaultFocusedStateId,
  keyboardMode,
  getStateDisabled,
  renderStateSelection,
  stateActions,
  onStateSelect,
  onStateDeselect,
  onFocusedStateIdChange,
  onStateActionSelect,
  selectedTransitionId,
  onTransitionSelect,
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
}: StateMachineDiagramProps) {
  const markerPrefix = React.useId().replace(/:/g, "");
  const canvasSettings = useDiagramCanvasSettings();
  const positionedStates = React.useMemo(
    () => positionStates(states, autoLayoutColumns),
    [autoLayoutColumns, states],
  );
  const stateMap = React.useMemo(
    () => new Map(positionedStates.map((state) => [state.id, state])),
    [positionedStates],
  );
  const validTransitions = transitions.filter(
    (transition) => stateMap.has(transition.source) && stateMap.has(transition.target),
  );
  const resolvedKeyboardMode = keyboardMode ?? (onStateSelect || stateActions ? "nodes" : "none");
  const focus = useDiagramItemFocus({
    items: positionedStates,
    enabled: resolvedKeyboardMode === "nodes",
    focusedId: focusedStateId,
    defaultFocusedId: defaultFocusedStateId,
    selectedId: selectedStateId,
    isItemDisabled: getStateDisabled,
    getNextItem: getNearestItemForKey,
    onFocusedItemChange: onFocusedStateIdChange,
    onSelect: onStateSelect,
    onDeselect: onStateDeselect,
  });
  const transitionRoutes = routeDiagramEdges(
    validTransitions,
    stateMap,
    positionedStates,
    getTransitionLabelBounds,
  );
  const routePoints = transitionRoutes.flatMap(({ route }) => route.points);
  const bounds = getSpatialBounds(positionedStates, routePoints);
  const canvasStyle = getDiagramCanvasStyle(bounds, {
    minHeight: 320,
    minWidth: 640,
    padding,
  });
  const interaction = useDiagramCanvasInteractions({
    interactiveFeatures,
    contentBounds: bounds,
    nodes: positionedStates.map((state) => ({
      id: state.id,
      item: state,
      label: state.label,
      bounds: { x: state.x, y: state.y, width: state.width, height: state.height },
    })),
    edges: transitionRoutes.map(({ edge: transition, route }) => ({
      id: transition.id,
      item: transition,
      sourceId: transition.source,
      targetId: transition.target,
      label: transition.event ?? transition.guard ?? transition.action,
      kind: transition.kind,
      direction: transition.direction,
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
  const markerId = `state-machine-diagram-arrow-${markerPrefix}`;

  return (
    <DiagramFigure
      diagram="state-machine-diagram"
      caption={caption}
      className={className}
      {...props}
    >
      <DiagramCanvas
        diagram="state-machine-diagram"
        ariaLabel={ariaLabel}
        interactive={Boolean(onStateSelect || stateActions || onTransitionSelect)}
        canvasStyle={canvasStyle}
        interaction={interaction}
        settings={canvasSettings}
      >
        <DiagramArrowMarker id={markerId} />
        {positionedStates.length ? (
          <>
            <g data-slot="state-machine-diagram-transitions">
              {transitionRoutes.map(({ edge: transition, route }) => (
                <TransitionShape
                  key={transition.id}
                  transition={transition}
                  markerId={markerId}
                  route={route}
                  selected={selectedTransitionId === transition.id}
                  onTransitionSelect={onTransitionSelect}
                  highlightState={interaction.getEdgeHighlightState(transition.id)}
                  interactionProps={interaction.getEdgeInteractionProps(transition.id)}
                />
              ))}
            </g>
            <g data-slot="state-machine-diagram-states">
              {positionedStates.map((state) => (
                <DiagramSvgItemInteraction
                  key={state.id}
                  item={state}
                  slot="state-machine-diagram-state"
                  selected={selectedStateId === state.id}
                  focused={focus.effectiveFocusedId === state.id}
                  disabled={Boolean(getStateDisabled?.(state))}
                  keyboardMode={resolvedKeyboardMode}
                  actions={
                    typeof stateActions === "function" ? stateActions(state) : (stateActions ?? [])
                  }
                  renderSelection={renderStateSelection}
                  onSelect={onStateSelect}
                  onFocus={focus.handleItemFocus}
                  onKeyDown={focus.handleItemKeyDown}
                  onActionSelect={onStateActionSelect}
                  setItemRef={(stateId, element) => {
                    focus.setItemElement(stateId, element);
                    interaction.setNodeElement(stateId, element);
                  }}
                  highlightState={interaction.getNodeHighlightState(state.id)}
                  interactionProps={interaction.getNodeInteractionProps(state.id)}
                >
                  <StateShape state={state} />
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

function TransitionShape({
  transition,
  markerId,
  route,
  selected,
  onTransitionSelect,
  highlightState,
  interactionProps,
}: {
  transition: StateMachineTransition;
  markerId: string;
  route: HullRoute;
  selected: boolean;
  onTransitionSelect?: StateMachineDiagramProps["onTransitionSelect"];
  highlightState?: "active" | "related" | "dimmed";
  interactionProps?: React.SVGProps<SVGGElement>;
}) {
  const points = route.points;
  const labelPoint = getRouteLabelPoint(route);
  const accessibleLabel = getReactNodeAccessibleName(
    transition.event ?? transition.guard ?? transition.action,
    transition.id,
  );

  return (
    <g
      data-diagram-edge="true"
      data-slot="state-machine-diagram-transition"
      data-kind={transition.kind ?? "transition"}
      data-selected={selected ? "true" : undefined}
      data-highlight-state={highlightState}
      role={onTransitionSelect ? "button" : undefined}
      aria-label={onTransitionSelect ? accessibleLabel : undefined}
      aria-pressed={onTransitionSelect ? selected : undefined}
      aria-describedby={interactionProps?.["aria-describedby"]}
      tabIndex={onTransitionSelect ? 0 : interactionProps?.tabIndex}
      className={cn(
        "data-[highlight-state=dimmed]:[&>path]:opacity-25",
        onTransitionSelect && "cursor-pointer outline-none",
      )}
      onClick={
        onTransitionSelect || interactionProps?.onClick
          ? (event) => {
              interactionProps?.onClick?.(event);
              onTransitionSelect?.(transition);
            }
          : undefined
      }
      onPointerEnter={interactionProps?.onPointerEnter}
      onPointerLeave={interactionProps?.onPointerLeave}
      onFocus={interactionProps?.onFocus}
      onBlur={interactionProps?.onBlur}
      onKeyDown={
        onTransitionSelect || interactionProps?.onKeyDown
          ? (event) => {
              interactionProps?.onKeyDown?.(event);
              if (onTransitionSelect && isActivationKey(event)) {
                event.preventDefault();
                onTransitionSelect(transition);
              }
            }
          : undefined
      }
    >
      <path
        d={pointsToPath(points)}
        fill="none"
        strokeWidth={selected ? 3 : 2}
        strokeDasharray={transition.kind === "internal" ? "6 6" : undefined}
        className={defaultEdgeToneClasses[transitionTone[transition.kind ?? "transition"]]}
        {...getArrowMarkerProps(transition.direction, markerId)}
      />
      {(transition.event || transition.guard || transition.action) && labelPoint ? (
        <foreignObject
          data-diagram-label="true"
          x={labelPoint.x + TRANSITION_LABEL_FRAME.x}
          y={labelPoint.y + TRANSITION_LABEL_FRAME.y}
          width={TRANSITION_LABEL_FRAME.width}
          height={TRANSITION_LABEL_FRAME.height}
        >
          <div className="mx-auto grid w-fit max-w-full rounded-md border bg-background px-2 py-1 text-center text-xs text-muted-foreground shadow-sm">
            {transition.event ? (
              <span className="font-medium text-foreground">{transition.event}</span>
            ) : null}
            {transition.guard ? <span>[{transition.guard}]</span> : null}
            {transition.action ? <span>{transition.action}</span> : null}
          </div>
        </foreignObject>
      ) : null}
    </g>
  );
}

function StateShape({ state }: { state: PositionedStateMachineState }) {
  if (state.kind === "initial" || state.kind === "final") {
    return (
      <g data-slot="state-machine-diagram-state" data-kind={state.kind} data-state-id={state.id}>
        <circle
          cx={state.x + state.width / 2}
          cy={state.y + state.height / 2}
          r={state.kind === "initial" ? 14 : 18}
          className={
            state.kind === "initial" ? "fill-foreground" : "fill-background stroke-foreground"
          }
          strokeWidth={2}
        />
        {state.kind === "final" ? (
          <circle
            cx={state.x + state.width / 2}
            cy={state.y + state.height / 2}
            r={10}
            className="fill-foreground"
          />
        ) : null}
      </g>
    );
  }

  return (
    <foreignObject
      data-slot="state-machine-diagram-state"
      x={state.x}
      y={state.y}
      width={state.width}
      height={state.height}
    >
      <div
        data-state-id={state.id}
        data-kind={state.kind ?? "state"}
        data-tone={state.tone ?? "default"}
        className={cn(
          "grid size-full content-center gap-1 rounded-md border p-3 text-center text-sm shadow-sm",
          defaultToneClasses[state.tone ?? "default"],
        )}
      >
        <div className="font-medium leading-5">{state.label}</div>
        {state.description ? (
          <div className="line-clamp-2 text-xs leading-4 text-muted-foreground">
            {state.description}
          </div>
        ) : null}
        {state.activities?.length ? (
          <div className="flex flex-wrap justify-center gap-x-1 text-xs text-muted-foreground">
            {state.activities.map((activity, index) => (
              <React.Fragment key={index}>
                {index > 0 ? <span aria-hidden="true">·</span> : null}
                <span>{activity}</span>
              </React.Fragment>
            ))}
          </div>
        ) : null}
      </div>
    </foreignObject>
  );
}

function getTransitionLabelBounds(transition: StateMachineTransition) {
  return estimateEdgeLabelBounds(
    [
      transition.event,
      typeof transition.guard === "string" ? `[${transition.guard}]` : transition.guard,
      transition.action,
    ],
    TRANSITION_LABEL_FRAME,
  );
}

function positionStates(
  states: readonly StateMachineState[],
  columns: number,
): PositionedStateMachineState[] {
  return states.map((state, index) => {
    const fallback = getAutoGridPosition(
      index,
      columns,
      { x: AUTO_LAYOUT_GAP_X, y: 88 },
      { width: STATE_WIDTH, height: STATE_HEIGHT },
    );
    const simple = state.kind === "initial" || state.kind === "final";

    return {
      ...state,
      x: clampFiniteNumber(state.x, fallback.x),
      y: clampFiniteNumber(state.y, fallback.y),
      width: simple ? 48 : Math.max(120, clampFiniteNumber(state.width, STATE_WIDTH)),
      height: simple ? 48 : Math.max(72, clampFiniteNumber(state.height, STATE_HEIGHT)),
    };
  });
}

export { StateMachineDiagram };
export type {
  DiagramPoint as StateMachineDiagramPoint,
  DiagramTone as StateMachineDiagramTone,
  PositionedStateMachineState,
};
