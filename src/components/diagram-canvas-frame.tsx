import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import {
  diagramCanvasLabelVisibilityClass,
  type DiagramBounds,
  type useDiagramCanvasInteractions,
  type useDiagramCanvasSettings,
} from "./diagram-utils";

/** The outer figure with its caption. `diagram` is the prefix of every `data-slot` inside it. */
export function DiagramFigure({
  diagram,
  caption,
  captionSlot,
  className,
  children,
  ...props
}: React.ComponentProps<"figure"> & {
  diagram: string;
  caption?: React.ReactNode;
  captionSlot?: string;
}) {
  return (
    <figure
      data-slot={diagram}
      className={cn(
        "grid min-w-0 gap-2 overflow-hidden rounded-md border bg-card text-card-foreground",
        className,
      )}
      {...props}
    >
      {children}
      {caption ? (
        <figcaption
          data-slot={captionSlot}
          className="border-t px-3 py-2 text-xs leading-5 text-muted-foreground"
        >
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

/** The scroll area, the SVG inside it, and the overlays of the shared canvas hooks. */
export function DiagramCanvas({
  diagram,
  ariaLabel,
  interactive,
  canvasStyle,
  svgClassName = "block min-h-80 w-full min-w-160 text-foreground",
  interaction,
  settings,
  scrollAreaProps,
  children,
}: {
  diagram: string;
  ariaLabel: string;
  /** An SVG with selectable content is a group; otherwise it is one image. */
  interactive: boolean;
  canvasStyle: React.CSSProperties;
  svgClassName?: string;
  interaction: Pick<
    ReturnType<typeof useDiagramCanvasInteractions>,
    "overlay" | "setScrollAreaElement" | "svgProps" | "touchAction" | "viewBox"
  >;
  settings?: ReturnType<typeof useDiagramCanvasSettings>;
  /** For diagrams whose scroll area is the tab stop itself, instead of a hidden button in it. */
  scrollAreaProps?: React.ComponentProps<"div"> & { tabIndex: 0 };
  children: React.ReactNode;
}) {
  const setInteractionScrollArea = interaction.setScrollAreaElement;
  const setSettingsScrollArea = settings?.setScrollAreaElement;
  const setScrollAreaElement = React.useCallback(
    (element: HTMLDivElement | null) => {
      setSettingsScrollArea?.(element);
      setInteractionScrollArea(element);
    },
    [setInteractionScrollArea, setSettingsScrollArea],
  );

  return (
    <div
      ref={setScrollAreaElement}
      data-slot={`${diagram}-scroll-area`}
      role="region"
      aria-label={`${ariaLabel} scroll area`}
      className="relative overflow-auto has-[>button:focus-visible]:ring-2 has-[>button:focus-visible]:ring-ring has-[>button:focus-visible]:ring-inset"
      {...scrollAreaProps}
    >
      {scrollAreaProps ? null : (
        <button type="button" className="sr-only">
          {`Focus ${diagram.replaceAll("-", " ")} scroll area`}
        </button>
      )}
      {interaction.overlay}
      <svg
        {...settings?.svgProps}
        data-slot={`${diagram}-svg`}
        role={interactive ? "group" : "img"}
        aria-label={ariaLabel}
        viewBox={interaction.viewBox}
        style={{ ...canvasStyle, touchAction: interaction.touchAction }}
        className={cn(svgClassName, settings && diagramCanvasLabelVisibilityClass)}
        {...interaction.svgProps}
      >
        {children}
      </svg>
      {settings?.menu}
    </div>
  );
}

/** Centered message for a canvas without items. */
export function DiagramEmptyText({
  bounds,
  slot,
  children,
}: {
  bounds: DiagramBounds;
  slot?: string;
  children: React.ReactNode;
}) {
  return (
    <text
      data-slot={slot}
      x={bounds.x + bounds.width / 2}
      y={bounds.y + bounds.height / 2}
      textAnchor="middle"
      dominantBaseline="middle"
      className="fill-muted-foreground text-sm"
    >
      {children}
    </text>
  );
}
