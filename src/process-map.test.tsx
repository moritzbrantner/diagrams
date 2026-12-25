import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { ProcessMap } from "./process-map";

describe("ProcessMap", () => {
  test("renders horizontal and vertical orientations with status metadata", () => {
    const steps = [
      {
        id: "plan",
        label: "Plan",
        status: "done" as const,
        tone: "success" as const,
      },
      {
        id: "build",
        label: "Build",
        status: "active" as const,
        tone: "accent" as const,
      },
      { id: "ship", label: "Ship", status: "pending" as const },
    ];
    const { rerender, container } = render(<ProcessMap steps={steps} />);

    expect(screen.getByRole("list")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("list").getAttribute("data-slot")).toBe("process-map-track");
    expect(within(screen.getByRole("list")).queryByRole("button", { name: "Zoom in" })).toBeNull();
    expect(
      container.querySelector('[data-slot="process-map"]')?.getAttribute("data-orientation"),
    ).toBe("horizontal");
    expect(
      container.querySelector('[data-slot="process-map-step"]')?.getAttribute("data-tone"),
    ).toBe("success");
    expect(
      container.querySelector('[data-slot="process-map-connector"]')?.getAttribute("aria-hidden"),
    ).toBe("true");

    rerender(<ProcessMap steps={steps} orientation="vertical" />);
    expect(
      container.querySelector('[data-slot="process-map"]')?.getAttribute("data-orientation"),
    ).toBe("vertical");
  });

  test("ProcessMap skips disabled steps during keyboard navigation and isolates actions", () => {
    const onFocusedStepIdChange = vi.fn();
    const onStepActionSelect = vi.fn();
    const onStepSelect = vi.fn();
    const onActionSelect = vi.fn();

    render(
      <ProcessMap
        defaultFocusedStepId="plan"
        selectedStepId="plan"
        steps={[
          { id: "plan", label: "Plan" },
          { id: "build", label: "Build" },
          { id: "ship", label: "Ship" },
        ]}
        getStepDisabled={(step) => step.id === "build"}
        stepActions={(step) => [
          {
            id: "inspect",
            label: `Inspect ${step.id}`,
            onSelect: onActionSelect,
          },
        ]}
        onFocusedStepIdChange={onFocusedStepIdChange}
        onStepActionSelect={onStepActionSelect}
        onStepSelect={onStepSelect}
      />,
    );

    fireEvent.keyDown(screen.getByRole("button", { name: /Plan/ }), { key: "ArrowRight" });
    expect(onFocusedStepIdChange).toHaveBeenCalledWith(expect.objectContaining({ id: "ship" }));

    fireEvent.keyDown(screen.getByRole("button", { name: /Ship/ }), { key: "Enter" });
    expect(onStepSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "ship" }));

    fireEvent.click(screen.getByRole("button", { name: "Inspect plan" }));
    expect(onActionSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "plan" }));
    expect(onStepActionSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "inspect" }),
      expect.objectContaining({ id: "plan" }),
    );
  });
});
