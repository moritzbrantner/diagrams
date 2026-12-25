"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { DiagramCanvas, DiagramEmptyText } from "./diagram-canvas-frame";
import { DiagramActionButton } from "./diagram-item-buttons";
import {
  clampFiniteNumber,
  defaultEdgeToneClasses,
  defaultToneClasses,
  getDiagramCanvasStyle,
  getReactNodeAccessibleName,
  type DiagramTone,
  useDiagramCanvasInteractions,
} from "./diagram-utils";
import { stepThroughItems, useDiagramItemFocus } from "./use-diagram-item-focus";

export type TimelineDiagramDate = Date | string | number;
export type TimelineDiagramItemKind = "milestone" | "event" | "deadline" | "release";

export type TimelineDiagramItem = {
  id: string;
  date: TimelineDiagramDate;
  label: React.ReactNode;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  kind?: TimelineDiagramItemKind;
  tone?: DiagramTone;
};

export type TimelineDiagramItemAction = {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: (item: PositionedTimelineItem) => void;
};

export type TimelineDiagramOrientation = "horizontal" | "vertical";

export type TimelineDiagramProps = Omit<React.ComponentProps<"figure">, "children"> & {
  items: readonly TimelineDiagramItem[];
  orientation?: TimelineDiagramOrientation;
  startDate?: TimelineDiagramDate;
  endDate?: TimelineDiagramDate;
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  selectedItemId?: string | null;
  focusedItemId?: string | null;
  defaultFocusedItemId?: string | null;
  keyboardMode?: "nodes" | "none";
  getItemDisabled?: (item: PositionedTimelineItem) => boolean;
  itemActions?:
    | readonly TimelineDiagramItemAction[]
    | ((item: PositionedTimelineItem) => readonly TimelineDiagramItemAction[]);
  onItemSelect?: (item: PositionedTimelineItem) => void;
  onItemDeselect?: () => void;
  onFocusedItemIdChange?: (item: PositionedTimelineItem | null) => void;
  onItemActionSelect?: (action: TimelineDiagramItemAction, item: PositionedTimelineItem) => void;
  visibleRange?: { startDate?: TimelineDiagramDate; endDate?: TimelineDiagramDate };
  groupBy?: "none" | "month" | "year";
};

type PositionedTimelineItem = TimelineDiagramItem & {
  timestamp: number;
  x: number;
  y: number;
};

const TIMELINE_WIDTH = 760;
const TIMELINE_HEIGHT = 220;
const TIMELINE_PADDING = 88;
const TIMELINE_AXIS_Y = 110;
/** Distance from the axis to the center of a card, which leaves room for the marker. */
const TIMELINE_CARD_OFFSET = 60;
const TIMELINE_CARD_HEIGHT = 92;

const getAdjacentItem = stepThroughItems({
  next: ["ArrowRight", "ArrowDown"],
  previous: ["ArrowLeft", "ArrowUp"],
});

function TimelineDiagram({
  items,
  orientation = "horizontal",
  startDate,
  endDate,
  ariaLabel = "Timeline diagram",
  caption,
  emptyMessage = "No timeline items.",
  selectedItemId,
  focusedItemId,
  defaultFocusedItemId,
  keyboardMode,
  getItemDisabled,
  itemActions,
  onItemSelect,
  onItemDeselect,
  onFocusedItemIdChange,
  onItemActionSelect,
  visibleRange,
  groupBy = "none",
  className,
  ...props
}: TimelineDiagramProps) {
  const datedItems = React.useMemo(() => {
    const rangeStart = toTimestamp(visibleRange?.startDate);
    const rangeEnd = toTimestamp(visibleRange?.endDate);
    const parsed = items
      .map((item) => ({ item, timestamp: toTimestamp(item.date) }))
      .filter((entry): entry is { item: TimelineDiagramItem; timestamp: number } =>
        Number.isFinite(entry.timestamp),
      )
      .filter(
        (entry) =>
          (!Number.isFinite(rangeStart) || entry.timestamp >= rangeStart) &&
          (!Number.isFinite(rangeEnd) || entry.timestamp <= rangeEnd),
      );
    const explicitStart = toTimestamp(startDate);
    const explicitEnd = toTimestamp(endDate);
    const minDate = Number.isFinite(explicitStart)
      ? explicitStart
      : Math.min(...parsed.map((entry) => entry.timestamp));
    const maxDate = Number.isFinite(explicitEnd)
      ? explicitEnd
      : Math.max(...parsed.map((entry) => entry.timestamp));
    const span = Math.max(1, maxDate - minDate);

    return parsed
      .sort((a, b) => a.timestamp - b.timestamp)
      .map<PositionedTimelineItem>(({ item, timestamp }, index) => ({
        ...item,
        timestamp,
        x:
          TIMELINE_PADDING +
          ((timestamp - minDate) / span) * (TIMELINE_WIDTH - TIMELINE_PADDING * 2),
        y: TIMELINE_AXIS_Y + (index % 2 === 0 ? -TIMELINE_CARD_OFFSET : TIMELINE_CARD_OFFSET),
      }));
  }, [endDate, items, startDate, visibleRange]);
  const resolvedKeyboardMode = keyboardMode ?? (onItemSelect || itemActions ? "nodes" : "none");
  const focus = useDiagramItemFocus({
    items: datedItems,
    enabled: resolvedKeyboardMode === "nodes",
    focusedId: focusedItemId,
    defaultFocusedId: defaultFocusedItemId,
    selectedId: selectedItemId,
    isItemDisabled: getItemDisabled,
    reportDisabledFocus: true,
    getNextItem: getAdjacentItem,
    onFocusedItemChange: onFocusedItemIdChange,
    onSelect: onItemSelect,
    onDeselect: onItemDeselect,
  });
  const bounds = { x: 0, y: 0, width: TIMELINE_WIDTH, height: TIMELINE_HEIGHT };
  const canvasStyle = getDiagramCanvasStyle(bounds, {
    minHeight: 224,
    minWidth: 640,
    padding: 0,
  });
  const interaction = useDiagramCanvasInteractions({
    interactiveFeatures: { viewport: true },
    contentBounds: bounds,
    nodes: datedItems.map((item) => ({
      id: item.id,
      item,
      label: item.label,
      bounds: {
        x: item.x - 82,
        y: item.y - TIMELINE_CARD_HEIGHT / 2,
        width: 164,
        height: TIMELINE_CARD_HEIGHT,
      },
    })),
    edges: [],
    padding: 0,
  });

  return (
    <figure
      data-slot="timeline-diagram"
      data-orientation={orientation}
      className={cn("grid min-w-0 gap-2 rounded-md border bg-card text-card-foreground", className)}
      {...props}
    >
      {orientation === "vertical" ? (
        <div role="list" aria-label={ariaLabel} className="grid gap-3 p-3">
          {datedItems.length ? (
            datedItems.map((item) => (
              <TimelineVerticalItem
                key={item.id}
                item={item}
                groupBy={groupBy}
                selected={selectedItemId === item.id}
                focused={focus.effectiveFocusedId === item.id}
                disabled={Boolean(getItemDisabled?.(item))}
                keyboardMode={resolvedKeyboardMode}
                actions={
                  typeof itemActions === "function" ? itemActions(item) : (itemActions ?? [])
                }
                onItemSelect={onItemSelect}
                onItemActionSelect={onItemActionSelect}
                onItemFocus={focus.handleItemFocus}
                onItemKeyDown={focus.handleItemKeyDown}
                setItemRef={focus.setItemElement}
              />
            ))
          ) : (
            <div className="p-6 text-center text-sm text-muted-foreground">{emptyMessage}</div>
          )}
        </div>
      ) : (
        <DiagramCanvas
          diagram="timeline-diagram"
          ariaLabel={ariaLabel}
          interactive={Boolean(onItemSelect || itemActions)}
          canvasStyle={canvasStyle}
          svgClassName="block min-h-56 w-full min-w-160"
          interaction={interaction}
        >
          <line
            data-slot="timeline-diagram-axis"
            x1={TIMELINE_PADDING}
            x2={TIMELINE_WIDTH - TIMELINE_PADDING}
            y1={TIMELINE_AXIS_Y}
            y2={TIMELINE_AXIS_Y}
            strokeWidth={2}
            className={defaultEdgeToneClasses.muted}
          />
          {datedItems.length ? (
            datedItems.map((item) => (
              <TimelineHorizontalItem
                key={item.id}
                item={item}
                groupBy={groupBy}
                selected={selectedItemId === item.id}
                focused={focus.effectiveFocusedId === item.id}
                disabled={Boolean(getItemDisabled?.(item))}
                keyboardMode={resolvedKeyboardMode}
                actions={
                  typeof itemActions === "function" ? itemActions(item) : (itemActions ?? [])
                }
                onItemSelect={onItemSelect}
                onItemActionSelect={onItemActionSelect}
                onItemFocus={focus.handleItemFocus}
                onItemKeyDown={focus.handleItemKeyDown}
                setItemRef={focus.setItemElement}
              />
            ))
          ) : (
            <DiagramEmptyText bounds={bounds}>{emptyMessage}</DiagramEmptyText>
          )}
        </DiagramCanvas>
      )}
      {caption ? (
        <figcaption className="border-t px-3 py-2 text-xs leading-5 text-muted-foreground">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

type TimelineItemProps = {
  item: PositionedTimelineItem;
  groupBy: NonNullable<TimelineDiagramProps["groupBy"]>;
  selected: boolean;
  focused: boolean;
  disabled: boolean;
  keyboardMode: "nodes" | "none";
  actions: readonly TimelineDiagramItemAction[];
  onItemSelect?: TimelineDiagramProps["onItemSelect"];
  onItemActionSelect?: TimelineDiagramProps["onItemActionSelect"];
  onItemFocus: (item: PositionedTimelineItem) => void;
  onItemKeyDown: (event: React.KeyboardEvent, item: PositionedTimelineItem) => void;
  setItemRef: (itemId: string, element: HTMLElement | SVGGElement | null) => void;
};

function TimelineHorizontalItem({
  item,
  groupBy,
  selected,
  focused,
  disabled,
  keyboardMode,
  actions,
  onItemSelect,
  onItemActionSelect,
  onItemFocus,
  onItemKeyDown,
  setItemRef,
}: TimelineItemProps) {
  const above = item.y < TIMELINE_AXIS_Y;
  const cardTop = item.y - TIMELINE_CARD_HEIGHT / 2;

  return (
    <g
      data-slot="timeline-diagram-marker"
      data-kind={item.kind ?? "event"}
      data-group={getTimelineGroup(item.timestamp, groupBy)}
      data-selected={selected ? "true" : undefined}
      data-focused={focused ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      role={onItemSelect ? (actions.length ? "group" : "button") : undefined}
      aria-label={onItemSelect ? getReactNodeAccessibleName(item.label, item.id) : undefined}
      aria-pressed={onItemSelect && !actions.length ? selected : undefined}
      tabIndex={keyboardMode === "nodes" && focused && !disabled ? 0 : -1}
      className={cn("outline-none", onItemSelect && "cursor-pointer", disabled && "opacity-60")}
      onClick={onItemSelect && !disabled ? () => onItemSelect(item) : undefined}
      onFocus={() => onItemFocus(item)}
      onKeyDown={(event) => onItemKeyDown(event, item)}
      ref={(element) => setItemRef(item.id, element)}
    >
      {selected || focused ? (
        <rect
          x={item.x - 90}
          y={cardTop - 4}
          width={180}
          height={TIMELINE_CARD_HEIGHT + 8}
          rx={10}
          className={cn("fill-transparent stroke-2", selected ? "stroke-primary" : "stroke-ring")}
        />
      ) : null}
      <line
        x1={item.x}
        x2={item.x}
        y1={TIMELINE_AXIS_Y}
        y2={above ? cardTop + TIMELINE_CARD_HEIGHT : cardTop}
        strokeWidth={1.5}
        className={defaultEdgeToneClasses[item.tone ?? "default"]}
      />
      <circle
        cx={item.x}
        cy={TIMELINE_AXIS_Y}
        r={6}
        className={cn(
          "stroke-2",
          item.tone === "danger"
            ? "fill-destructive stroke-destructive"
            : "fill-background stroke-primary",
        )}
      />
      <foreignObject x={item.x - 82} y={cardTop} width={164} height={TIMELINE_CARD_HEIGHT}>
        <div className={cn("flex size-full flex-col", above && "justify-end")}>
          <div
            data-slot="timeline-diagram-item"
            data-tone={item.tone ?? "default"}
            className={cn(
              "grid max-h-full gap-1 overflow-hidden rounded-md border p-2 text-xs",
              defaultToneClasses[item.tone ?? "default"],
            )}
          >
            <div className="font-medium leading-4">{item.label}</div>
            <div className="text-muted-foreground">{formatDate(item.timestamp)}</div>
            {item.meta ? <div className="text-muted-foreground">{item.meta}</div> : null}
          </div>
        </div>
      </foreignObject>
      {actions.length ? (
        <foreignObject x={item.x + 86} y={item.y - 42} width={96} height={28}>
          <div className="flex gap-1">
            {actions.map((action) => (
              <DiagramActionButton
                key={action.id}
                data-slot="timeline-diagram-item-action"
                action={action}
                onAction={() => {
                  action.onSelect?.(item);
                  onItemActionSelect?.(action, item);
                }}
              />
            ))}
          </div>
        </foreignObject>
      ) : null}
    </g>
  );
}

function TimelineVerticalItem({
  item,
  groupBy,
  selected,
  focused,
  disabled,
  keyboardMode,
  actions,
  onItemSelect,
  onItemActionSelect,
  onItemFocus,
  onItemKeyDown,
  setItemRef,
}: TimelineItemProps) {
  return (
    <div
      role={onItemSelect && !actions.length ? "button" : "listitem"}
      aria-label={onItemSelect ? getReactNodeAccessibleName(item.label, item.id) : undefined}
      aria-pressed={onItemSelect ? selected : undefined}
      data-slot="timeline-diagram-item"
      data-kind={item.kind ?? "event"}
      data-tone={item.tone ?? "default"}
      data-group={getTimelineGroup(item.timestamp, groupBy)}
      data-selected={selected ? "true" : undefined}
      data-focused={focused ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      tabIndex={keyboardMode === "nodes" && focused && !disabled ? 0 : -1}
      className={cn(
        "grid gap-1 rounded-md border p-3 outline-none",
        defaultToneClasses[item.tone ?? "default"],
        selected && "ring-2 ring-primary",
        focused && !selected && "ring-2 ring-ring/70",
        disabled && "opacity-60",
        onItemSelect && "cursor-pointer",
      )}
      onClick={onItemSelect && !disabled ? () => onItemSelect(item) : undefined}
      onFocus={() => onItemFocus(item)}
      onKeyDown={(event) => onItemKeyDown(event, item)}
      ref={(element) => setItemRef(item.id, element)}
    >
      {groupBy !== "none" ? (
        <div className="text-[11px] font-medium uppercase text-muted-foreground">
          {getTimelineGroup(item.timestamp, groupBy)}
        </div>
      ) : null}
      <div className="text-xs font-medium text-muted-foreground">{formatDate(item.timestamp)}</div>
      <div className="font-medium leading-5">{item.label}</div>
      {item.description ? (
        <div className="text-sm text-muted-foreground">{item.description}</div>
      ) : null}
      {item.meta ? <div className="text-xs text-muted-foreground">{item.meta}</div> : null}
      {actions.length ? (
        <div className="flex gap-1">
          {actions.map((action) => (
            <DiagramActionButton
              key={action.id}
              data-slot="timeline-diagram-item-action"
              action={action}
              onAction={() => {
                action.onSelect?.(item);
                onItemActionSelect?.(action, item);
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function toTimestamp(date: TimelineDiagramDate | undefined) {
  if (date === undefined) {
    return Number.NaN;
  }

  const value = date instanceof Date ? date.getTime() : new Date(date).getTime();

  return clampFiniteNumber(value, Number.NaN);
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(timestamp),
  );
}

function getTimelineGroup(
  timestamp: number,
  groupBy: NonNullable<TimelineDiagramProps["groupBy"]>,
) {
  if (groupBy === "year") {
    return new Intl.DateTimeFormat("en", { year: "numeric" }).format(new Date(timestamp));
  }

  if (groupBy === "month") {
    return new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(
      new Date(timestamp),
    );
  }

  return "none";
}

export { TimelineDiagram };
export type { DiagramTone as TimelineDiagramTone, PositionedTimelineItem };
