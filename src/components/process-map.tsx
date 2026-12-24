"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { DiagramActionButton } from "./diagram-item-buttons";
import { useDiagramZoomControls } from "./diagram-utils";
import { stepThroughItems, useDiagramItemFocus } from "./use-diagram-item-focus";

type ProcessMapOrientation = "horizontal" | "vertical";
type ProcessMapTone = "default" | "accent" | "success" | "warning" | "danger" | "muted";
type ProcessMapStatus = "pending" | "active" | "done" | "blocked" | "warning";

type ProcessMapStepAction = {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: (step: ProcessMapStepData) => void;
};

type ProcessMapStepData = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  status?: ProcessMapStatus;
  tone?: ProcessMapTone;
  icon?: React.ComponentType<{ className?: string }>;
};

type ProcessMapProps = React.ComponentProps<"div"> & {
  steps?: readonly ProcessMapStepData[];
  orientation?: ProcessMapOrientation;
  selectedStepId?: string | null;
  focusedStepId?: string | null;
  defaultFocusedStepId?: string | null;
  keyboardMode?: "nodes" | "none";
  getStepDisabled?: (step: ProcessMapStepData) => boolean;
  stepActions?:
    | readonly ProcessMapStepAction[]
    | ((step: ProcessMapStepData) => readonly ProcessMapStepAction[]);
  onStepSelect?: (step: ProcessMapStepData) => void;
  onStepDeselect?: () => void;
  onFocusedStepIdChange?: (step: ProcessMapStepData | null) => void;
  onStepActionSelect?: (action: ProcessMapStepAction, step: ProcessMapStepData) => void;
};

export type ProcessMapStepProps = React.ComponentProps<"div"> & {
  step?: ProcessMapStepData;
  selected?: boolean;
  focused?: boolean;
  disabled?: boolean;
  actions?: readonly ProcessMapStepAction[];
  onActionSelect?: (action: ProcessMapStepAction, step: ProcessMapStepData) => void;
};

export type ProcessMapConnectorProps = React.ComponentProps<"div"> & {
  orientation?: ProcessMapOrientation;
};

const toneClasses: Record<ProcessMapTone, string> = {
  default: "border-border bg-card",
  accent: "border-primary/40 bg-primary/5",
  success: "border-emerald-500/40 bg-emerald-500/10",
  warning: "border-amber-500/50 bg-amber-500/10",
  danger: "border-destructive/40 bg-destructive/10",
  muted: "border-border bg-muted/50",
};

const getAdjacentStep = stepThroughItems({
  next: ["ArrowRight", "ArrowDown"],
  previous: ["ArrowLeft", "ArrowUp"],
});

function ProcessMap({
  steps,
  orientation = "horizontal",
  selectedStepId,
  focusedStepId,
  defaultFocusedStepId,
  keyboardMode,
  getStepDisabled,
  stepActions,
  onStepSelect,
  onStepDeselect,
  onFocusedStepIdChange,
  onStepActionSelect,
  children,
  className,
  role,
  ...props
}: ProcessMapProps) {
  const isDataDriven = Boolean(steps?.length);
  const resolvedKeyboardMode = keyboardMode ?? (onStepSelect || stepActions ? "nodes" : "none");
  const focus = useDiagramItemFocus({
    items: steps ?? [],
    enabled: resolvedKeyboardMode === "nodes",
    focusedId: focusedStepId,
    defaultFocusedId: defaultFocusedStepId,
    selectedId: selectedStepId,
    isItemDisabled: getStepDisabled,
    reportDisabledFocus: true,
    getNextItem: getAdjacentStep,
    onFocusedItemChange: onFocusedStepIdChange,
    onSelect: onStepSelect,
    onDeselect: onStepDeselect,
  });
  const { controls: zoomControls, zoomStyle } = useDiagramZoomControls();

  return (
    <div
      data-slot="process-map"
      data-orientation={orientation}
      role={role}
      className={cn(
        "relative w-full max-w-full min-w-0 overflow-auto rounded-md border bg-card/60 p-3 text-card-foreground",
        className,
      )}
      {...props}
    >
      {zoomControls}
      <div
        data-slot="process-map-track"
        role={isDataDriven && role === undefined ? "list" : undefined}
        className={cn(
          "flex min-w-0 gap-3",
          orientation === "vertical"
            ? "flex-col"
            : "min-w-max flex-col md:flex-row md:items-stretch",
        )}
        style={zoomStyle}
      >
        {isDataDriven
          ? steps?.map((step, index) => (
              <React.Fragment key={step.id}>
                <div role={role === undefined ? "listitem" : undefined}>
                  <ProcessMapStep
                    step={step}
                    role={onStepSelect ? "button" : undefined}
                    aria-pressed={onStepSelect ? selectedStepId === step.id : undefined}
                    aria-disabled={getStepDisabled?.(step) || undefined}
                    selected={selectedStepId === step.id}
                    focused={focus.effectiveFocusedId === step.id}
                    disabled={Boolean(getStepDisabled?.(step))}
                    actions={
                      typeof stepActions === "function" ? stepActions(step) : (stepActions ?? [])
                    }
                    tabIndex={
                      resolvedKeyboardMode === "nodes" &&
                      focus.effectiveFocusedId === step.id &&
                      !getStepDisabled?.(step)
                        ? 0
                        : -1
                    }
                    onFocus={() => focus.handleItemFocus(step)}
                    onKeyDown={(event) => focus.handleItemKeyDown(event, step)}
                    onClick={
                      onStepSelect && !getStepDisabled?.(step)
                        ? () => onStepSelect(step)
                        : undefined
                    }
                    onActionSelect={onStepActionSelect}
                    ref={(element) => focus.setItemElement(step.id, element)}
                  />
                </div>
                {index < steps.length - 1 ? (
                  <ProcessMapConnector orientation={orientation} />
                ) : null}
              </React.Fragment>
            ))
          : children}
      </div>
    </div>
  );
}

function ProcessMapStep({
  step,
  selected,
  focused,
  disabled,
  actions = [],
  onActionSelect,
  children,
  className,
  ...props
}: ProcessMapStepProps) {
  const Icon = step?.icon;
  const tone = step?.tone ?? "default";

  return (
    <div
      data-slot="process-map-step"
      data-status={step?.status}
      data-tone={tone}
      data-selected={selected ? "true" : undefined}
      data-focused={focused ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      className={cn(
        "grid min-h-28 w-full min-w-0 gap-2 rounded-md border p-4 outline-none md:w-56 md:min-w-56",
        toneClasses[tone],
        selected && "ring-2 ring-primary",
        focused && !selected && "ring-2 ring-ring/70",
        disabled && "opacity-60",
        className,
      )}
      {...props}
    >
      {step ? (
        <>
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div data-slot="process-map-step-label" className="font-medium leading-5">
              {step.label}
            </div>
            {Icon ? (
              <Icon
                data-slot="process-map-step-icon"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
            ) : null}
            {actions.length ? (
              <div className="flex shrink-0 gap-1">
                {actions.map((action) => (
                  <DiagramActionButton
                    key={action.id}
                    data-slot="process-map-step-action"
                    data-action-id={action.id}
                    action={action}
                    onAction={() => {
                      action.onSelect?.(step);
                      onActionSelect?.(action, step);
                    }}
                  />
                ))}
              </div>
            ) : null}
          </div>
          {step.description ? (
            <div
              data-slot="process-map-step-description"
              className="text-sm leading-5 text-muted-foreground"
            >
              {step.description}
            </div>
          ) : null}
          {step.meta ? (
            <div
              data-slot="process-map-step-meta"
              className="mt-auto text-xs font-medium text-muted-foreground"
            >
              {step.meta}
            </div>
          ) : null}
        </>
      ) : (
        children
      )}
    </div>
  );
}

function ProcessMapConnector({
  orientation = "horizontal",
  className,
  ...props
}: ProcessMapConnectorProps) {
  return (
    <div
      data-slot="process-map-connector"
      data-orientation={orientation}
      aria-hidden="true"
      className={cn(
        "shrink-0 self-center bg-border",
        orientation === "vertical" ? "h-8 w-px" : "h-px w-8 md:h-px md:w-10",
        className,
      )}
      {...props}
    />
  );
}

export { ProcessMap, ProcessMapStep, ProcessMapConnector };
export type {
  ProcessMapProps,
  ProcessMapStepData,
  ProcessMapOrientation,
  ProcessMapStatus,
  ProcessMapStepAction,
  ProcessMapTone,
};
