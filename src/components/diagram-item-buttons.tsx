import { cn } from "@moritzbrantner/ui";

import { getReactNodeAccessibleName, type DiagramItemAction } from "./diagram-utils";

import type * as React from "react";

/** One icon-sized button for a consumer-defined item action. Clicks never select the item. */
export function DiagramActionButton({
  action,
  onAction,
  ...props
}: Omit<React.ComponentProps<"button">, "children" | "className" | "disabled" | "onClick"> & {
  action: Pick<DiagramItemAction<never>, "destructive" | "disabled" | "icon" | "id" | "label">;
  onAction: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={getReactNodeAccessibleName(action.label, action.id)}
      disabled={action.disabled}
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-sm border bg-background/90 text-xs font-medium shadow-sm outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
        action.destructive && "text-destructive",
      )}
      onClick={(event) => {
        event.stopPropagation();
        onAction();
      }}
      {...props}
    >
      {action.icon ?? action.label}
    </button>
  );
}

/** The "Show"/"Hide" button that collapses or expands part of an SVG diagram. */
export function DiagramSvgToggleButton({
  slot,
  ariaLabel,
  x,
  y,
  width,
  onToggle,
  children,
}: {
  slot: string;
  ariaLabel: string;
  x: number;
  y: number;
  width: number;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <foreignObject x={x} y={y} width={width} height={28}>
      <button
        type="button"
        data-slot={slot}
        aria-label={ariaLabel}
        className="inline-flex h-7 items-center rounded-sm border bg-background/90 px-2 text-xs font-medium shadow-sm outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
      >
        {children}
      </button>
    </foreignObject>
  );
}
