"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import type { DiagramBoundsItem, DiagramItemAction } from "../diagram-types";

const defaultHighlightClass =
  "data-[highlight-state=related]:opacity-100 data-[disabled=true]:data-[highlight-state=related]:opacity-60 data-[highlight-state=dimmed]:[&_foreignObject>div]:border-muted-foreground/30 data-[highlight-state=dimmed]:[&_foreignObject>div]:shadow-none data-[highlight-state=dimmed]:[&_foreignObject_svg]:opacity-40 data-[highlight-state=dimmed]:[&_path]:opacity-25 data-[highlight-state=dimmed]:[&_rect]:opacity-25 data-[highlight-state=dimmed]:[&_circle]:opacity-25 data-[highlight-state=active]:[&_[data-slot$='-node']>div]:ring-2 data-[highlight-state=active]:[&_[data-slot$='-node']>div]:ring-ring/60 data-[highlight-state=active]:[&_[data-slot$='-summary-node']>div]:ring-2 data-[highlight-state=active]:[&_[data-slot$='-summary-node']>div]:ring-ring/60";

/**
 * Tailwind finds classes by scanning source text, so class names are always written out and never
 * built from a slot name.
 */
export const diagramSvgSelectableClass =
  "cursor-pointer focus-visible:[&_[data-slot$='-focus']]:stroke-ring";

/** Wraps one item with selection, focus, highlight and its actions. */
export function DiagramSvgItemInteraction<
  TItem extends Required<Pick<DiagramBoundsItem, "x" | "y" | "width" | "height">> & {
    id: string;
    label?: React.ReactNode;
  },
>({
  item,
  slot,
  idAttribute = "data-item-id",
  highlightClass = defaultHighlightClass,
  selected,
  focused,
  disabled,
  keyboardMode,
  actions,
  actionPlacement,
  accessibleName,
  nameFromContent = true,
  renderSelection,
  onSelect,
  onFocus,
  onKeyDown,
  onActionSelect,
  setItemRef,
  highlightState,
  interactionProps,
  children,
}: {
  item: TItem;
  slot: string;
  idAttribute?: "data-item-id" | "data-node-id";
  highlightClass?: string;
  selected: boolean;
  focused: boolean;
  disabled: boolean;
  keyboardMode: "nodes" | "none";
  actions?: readonly DiagramItemAction<TItem>[];
  actionPlacement?: DiagramSvgItemActionPlacement;
  accessibleName?: string;
  /**
   * A button item is named by its rendered content (label, description, badges), so the name
   * contains the visible text (axe label-content-name-mismatch). Items without visible text, and
   * every item when this is false, get `accessibleName` as their label.
   */
  nameFromContent?: boolean;
  renderSelection?: (item: TItem) => React.ReactNode;
  onSelect?: (item: TItem) => void;
  onFocus: (item: TItem) => void;
  onKeyDown: (event: React.KeyboardEvent<SVGGElement>, item: TItem) => void;
  onActionSelect?: (action: DiagramItemAction<TItem>, item: TItem) => void;
  setItemRef: (itemId: string, element: SVGGElement | null) => void;
  highlightState?: "active" | "related" | "dimmed";
  interactionProps?: React.SVGProps<SVGGElement>;
  children: React.ReactNode;
}) {
  const resolvedActions = actions ?? [];
  const resolvedAccessibleName = accessibleName ?? getReactNodeAccessibleName(item.label, item.id);
  const role = onSelect && resolvedActions.length === 0 ? "button" : undefined;
  const elementRef = React.useRef<SVGGElement | null>(null);
  const [hasVisibleContent, setHasVisibleContent] = React.useState(false);
  React.useLayoutEffect(() => {
    if (nameFromContent) {
      setHasVisibleContent((elementRef.current?.textContent ?? "").trim() !== "");
    }
  }, [item, children, nameFromContent]);

  return (
    <g
      data-slot={`${slot}-interaction`}
      {...{ [idAttribute]: item.id }}
      data-selected={selected ? "true" : undefined}
      data-focused={focused ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      data-highlight-state={highlightState}
      role={role}
      aria-label={role && !hasVisibleContent ? resolvedAccessibleName : undefined}
      aria-pressed={role ? selected : undefined}
      aria-disabled={role ? disabled || undefined : undefined}
      tabIndex={keyboardMode === "nodes" && focused && !disabled ? 0 : -1}
      className={[
        "outline-none",
        onSelect ? diagramSvgSelectableClass : "",
        disabled ? "opacity-60" : "",
        highlightClass,
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={onSelect && !disabled ? () => onSelect(item) : undefined}
      onPointerEnter={interactionProps?.onPointerEnter}
      onPointerLeave={interactionProps?.onPointerLeave}
      onFocus={(event) => {
        interactionProps?.onFocus?.(event);
        onFocus(item);
      }}
      onBlur={interactionProps?.onBlur}
      onKeyDown={(event) => {
        interactionProps?.onKeyDown?.(event);
        onKeyDown(event, item);
      }}
      ref={(element) => {
        elementRef.current = element;
        setItemRef(item.id, element);
      }}
    >
      {selected ? (
        (renderSelection?.(item) ?? (
          <rect
            data-slot={`${slot}-focus`}
            x={item.x - 6}
            y={item.y - 6}
            width={item.width + 12}
            height={item.height + 12}
            rx="12"
            className="fill-transparent stroke-primary stroke-2"
          />
        ))
      ) : focused ? (
        <rect
          data-slot={`${slot}-focus`}
          x={item.x - 6}
          y={item.y - 6}
          width={item.width + 12}
          height={item.height + 12}
          rx="12"
          className="fill-transparent stroke-ring stroke-2"
        />
      ) : null}
      {children}
      {resolvedActions.length ? (
        <DiagramSvgItemActions
          actions={resolvedActions}
          item={item}
          slot={slot}
          placement={actionPlacement}
          onActionSelect={onActionSelect}
        />
      ) : null}
    </g>
  );
}

type DiagramSvgItemActionPlacement = "inside-bottom-end" | "outside-top-end";

/** The row of action buttons at the edge of an item. */
export function DiagramSvgItemActions<TItem extends { id: string }>({
  actions,
  item,
  slot,
  placement,
  onActionSelect,
}: {
  actions: readonly DiagramItemAction<TItem>[];
  item: TItem & Required<Pick<DiagramBoundsItem, "x" | "y" | "width" | "height">>;
  slot: string;
  placement?: DiagramSvgItemActionPlacement;
  onActionSelect?: (action: DiagramItemAction<TItem>, item: TItem) => void;
}) {
  const actionSize = 28;
  const actionGap = 4;
  const width = actions.length * actionSize + Math.max(0, actions.length - 1) * actionGap;

  return (
    <foreignObject
      data-slot={`${slot}-actions`}
      data-placement={placement}
      x={item.x + item.width - width - 8}
      y={
        placement === "outside-top-end"
          ? item.y - actionSize - 4
          : item.y + item.height - actionSize - 8
      }
      width={width}
      height={actionSize}
    >
      <div className="flex gap-1">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            data-slot={`${slot}-action`}
            data-action-id={action.id}
            data-destructive={action.destructive ? "true" : undefined}
            aria-label={getReactNodeAccessibleName(action.label, action.id)}
            disabled={action.disabled}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-sm border bg-background/90 text-xs font-medium text-foreground shadow-sm outline-none transition-colors",
              "hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
              action.destructive
                ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                : "",
              "[&_svg]:size-3.5",
            )}
            onClick={(event) => {
              event.stopPropagation();
              action.onSelect?.(item);
              onActionSelect?.(action, item);
            }}
          >
            {action.icon ?? action.label}
          </button>
        ))}
      </div>
    </foreignObject>
  );
}

function getReactNodeAccessibleName(value: React.ReactNode, fallback: string) {
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}
