import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { ArchitectureDiagram } from "./architecture-diagram";
import { DecisionTree } from "./decision-tree";
import { DependencyGraph } from "./dependency-graph";
import { EntityRelationshipDiagram } from "./entity-relationship-diagram";
import { GanttChart } from "./gantt-chart";
import { JourneyMap } from "./journey-map";
import { MindMap } from "./mind-map";
import { ProcessMap } from "./process-map";
import { SequenceDiagram } from "./sequence-diagram";
import { StateMachineDiagram } from "./state-machine-diagram";
import { SwimlaneDiagram } from "./swimlane-diagram";
import { TimelineDiagram } from "./timeline-diagram";

describe("Next diagram primitives", () => {
  test("renders sequence, timeline, and journey diagrams with accessible surfaces", () => {
    const { container } = render(
      <>
        <SequenceDiagram
          ariaLabel="Checkout sequence"
          participants={[
            { id: "client", label: "Client" },
            { id: "api", label: "API" },
          ]}
          messages={[
            { id: "request", from: "client", to: "api", label: "Request" },
            { id: "invalid", from: "client", to: "missing", label: "Invalid" },
          ]}
        />
        <TimelineDiagram
          ariaLabel="Release timeline"
          orientation="vertical"
          items={[
            { id: "scope", date: "2026-04-01", label: "Scope" },
            { id: "bad", date: "bad-date", label: "Invalid" },
          ]}
        />
        <JourneyMap
          ariaLabel="Adoption journey"
          phases={[{ id: "discover", label: "Discover" }]}
          touchpoints={[
            { id: "docs", phaseId: "discover", label: "Read docs" },
            { id: "missing", phaseId: "missing", label: "Missing" },
          ]}
        />
      </>,
    );

    expect(screen.getByRole("img", { name: "Checkout sequence" })).toBeTruthy();
    expect(screen.getByText("Request")).toBeTruthy();
    expect(screen.queryByText("Invalid")).toBeNull();
    expect(screen.getByRole("list", { name: "Release timeline" })).toBeTruthy();
    expect(
      container.querySelector('[data-slot="timeline-diagram"]')?.getAttribute("data-orientation"),
    ).toBe("vertical");
    expect(screen.getByRole("grid", { name: "Adoption journey" })).toBeTruthy();
    expect(screen.queryByText("Missing")).toBeNull();
  });

  test("renders node-edge diagrams, filters invalid references, and honors manual paths", () => {
    const manualPoints = [
      { x: 10, y: 20 },
      { x: 120, y: 60 },
      { x: 240, y: 20 },
    ];
    const { container } = render(
      <>
        <SwimlaneDiagram
          ariaLabel="Release swimlanes"
          lanes={[{ id: "team", label: "Team" }]}
          steps={[
            { id: "start", laneId: "team", label: "Start" },
            { id: "end", laneId: "team", label: "End" },
          ]}
          connectors={[
            { id: "valid", source: "start", target: "end", label: "next", points: manualPoints },
            { id: "invalid", source: "start", target: "missing" },
          ]}
        />
        <DependencyGraph
          ariaLabel="Dependency graph"
          nodes={[
            { id: "app", label: "App" },
            { id: "pkg", label: "Package" },
          ]}
          edges={[
            { id: "valid", source: "app", target: "pkg" },
            { id: "invalid", source: "app", target: "missing" },
          ]}
        />
        <ArchitectureDiagram
          ariaLabel="Architecture"
          nodes={[
            { id: "api", label: "API" },
            { id: "db", label: "DB", kind: "database" },
          ]}
          connections={[{ id: "api-db", source: "api", target: "db" }]}
        />
      </>,
    );

    expect(screen.getByRole("img", { name: "Release swimlanes" })).toBeTruthy();
    expect(container.querySelectorAll('[data-slot="swimlane-diagram-connector"]')).toHaveLength(1);
    expect(
      container.querySelector('[data-slot="swimlane-diagram-connector"] path')?.getAttribute("d"),
    ).toContain("M 10 20 L 120 60 L 240 20");
    expect(screen.getByRole("img", { name: "Dependency graph" })).toBeTruthy();
    expect(container.querySelectorAll('[data-slot="dependency-graph-edge"]')).toHaveLength(1);
    expect(screen.getByRole("img", { name: "Architecture" })).toBeTruthy();
    expect(screen.getByText("DB")).toBeTruthy();
  });

  test("renders ERD, decision, state machine, and mind map diagrams", () => {
    const decisionRoot = {
      id: "ready",
      label: "Ready?",
      children: [
        {
          id: "yes",
          label: "Yes",
          target: { id: "ship", label: "Ship", kind: "outcome" as const },
        },
      ],
    };
    const mindRoot = {
      id: "diagrams",
      label: "Diagrams",
      children: [{ id: "workflow", label: "Workflow" }],
    };
    const decisionSnapshot = structuredClone(decisionRoot);
    const mindSnapshot = structuredClone(mindRoot);
    const { container } = render(
      <>
        <EntityRelationshipDiagram
          ariaLabel="Order ERD"
          entities={[
            { id: "orders", name: "orders", fields: [{ id: "id", name: "id", key: "primary" }] },
            { id: "customers", name: "customers", x: 320, y: 80 },
            { id: "payments", name: "payments", x: 280, y: 0 },
            { id: "invoices", name: "invoices", x: 0, y: 120 },
          ]}
          relations={[
            {
              id: "valid",
              source: "customers",
              target: "orders",
              sourceCardinality: "one",
              targetCardinality: "zero-or-many",
            },
            {
              id: "offset",
              source: "invoices",
              target: "payments",
            },
          ]}
        />
        <DecisionTree ariaLabel="Release decision" root={decisionRoot} />
        <StateMachineDiagram
          ariaLabel="Release states"
          states={[
            { id: "draft", label: "Draft" },
            { id: "review", label: "Review" },
          ]}
          transitions={[{ id: "submit", source: "draft", target: "review", event: "submit" }]}
        />
        <MindMap ariaLabel="Diagram mind map" root={mindRoot} />
      </>,
    );

    expect(screen.getByRole("img", { name: "Order ERD" })).toBeTruthy();
    expect(screen.getByText("orders")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Release decision" })).toBeTruthy();
    expect(
      container.querySelector('[data-slot="decision-tree"]')?.getAttribute("data-layout"),
    ).toBe("tree");
    expect(screen.getByRole("img", { name: "Release states" })).toBeTruthy();
    expect(screen.getByText("submit")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Diagram mind map" })).toBeTruthy();
    expect(screen.getByText("Workflow")).toBeTruthy();
    const offsetRelationPath = container
      .querySelectorAll('[data-slot="entity-relationship-diagram-relation"] path')[1]
      ?.getAttribute("d");

    if (!offsetRelationPath) {
      throw new Error("Expected ERD offset relation path");
    }

    const offsetRelationCoordinates =
      offsetRelationPath.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];

    expect(offsetRelationCoordinates.length).toBeGreaterThanOrEqual(4);
    expect(offsetRelationCoordinates[0]).toBeCloseTo(offsetRelationCoordinates[2]);
    expect(offsetRelationCoordinates[1]).not.toBeCloseTo(offsetRelationCoordinates[3]);
    expect(offsetRelationCoordinates[offsetRelationCoordinates.length - 4]).toBeCloseTo(
      offsetRelationCoordinates[offsetRelationCoordinates.length - 2],
    );
    expect(offsetRelationCoordinates[offsetRelationCoordinates.length - 3]).not.toBeCloseTo(
      offsetRelationCoordinates[offsetRelationCoordinates.length - 1],
    );
    expect(decisionRoot).toEqual(decisionSnapshot);
    expect(mindRoot).toEqual(mindSnapshot);
  });
});

describe("Interactive diagram additions", () => {
  test("collapses architecture boundaries and hierarchical branches", () => {
    const { rerender } = render(
      <ArchitectureDiagram
        nodes={[
          { id: "api", label: "API", boundaryId: "platform", x: 0, y: 0 },
          { id: "db", label: "DB", boundaryId: "platform", x: 260, y: 0 },
          { id: "user", label: "User", x: 520, y: 0 },
        ]}
        boundaries={[{ id: "platform", label: "Platform" }]}
        connections={[{ id: "user-api", source: "user", target: "api" }]}
        collapsedBoundaryIds={["platform"]}
      />,
    );

    expect(screen.queryByText("API")).toBeNull();
    expect(screen.getByText("Platform")).toBeTruthy();

    rerender(
      <DecisionTree
        expandedNodeIds={["root"]}
        root={{
          id: "root",
          label: "Launch?",
          children: [
            {
              id: "root-yes",
              label: "Yes",
              target: {
                id: "yes",
                label: "Yes",
                children: [
                  { id: "yes-ship", label: "Ship", target: { id: "ship", label: "Ship" } },
                ],
              },
            },
          ],
        }}
      />,
    );
    expect(screen.getAllByText("Yes").length).toBeGreaterThan(0);
    expect(screen.queryByText("Ship")).toBeNull();

    rerender(
      <MindMap
        expandedNodeIds={["root"]}
        root={{
          id: "root",
          label: "Release",
          children: [{ id: "scope", label: "Scope", children: [{ id: "risk", label: "Risk" }] }],
        }}
      />,
    );
    expect(screen.getByText("Scope")).toBeTruthy();
    expect(screen.queryByText("Risk")).toBeNull();
  });

  test("selects workflow and timeline domain items without invalid geometry", () => {
    const onStepSelect = vi.fn();
    const onMessageSelect = vi.fn();
    const onTaskSelect = vi.fn();
    const onTimelineSelect = vi.fn();
    const onJourneyItemSelect = vi.fn();
    const { container } = render(
      <>
        <ProcessMap
          steps={[
            { id: "plan", label: "Plan" },
            { id: "ship", label: "Ship" },
          ]}
          onStepSelect={onStepSelect}
        />
        <SequenceDiagram
          participants={[
            { id: "client", label: "Client" },
            { id: "api", label: "API" },
          ]}
          messages={[{ id: "request", from: "client", to: "api", label: "Request" }]}
          onMessageSelect={onMessageSelect}
        />
        <GanttChart
          tasks={[
            {
              id: "brief",
              label: "Brief",
              startDate: "2026-04-01",
              endDate: "2026-04-03",
            },
          ]}
          onTaskSelect={onTaskSelect}
          todayDate="2026-04-02"
        />
        <TimelineDiagram
          items={[{ id: "release", date: "2026-04-01", label: "Release" }]}
          onItemSelect={onTimelineSelect}
          visibleRange={{ startDate: "2026-01-01", endDate: "2026-12-31" }}
          groupBy="month"
        />
        <JourneyMap
          phases={[{ id: "buy", label: "Buy" }]}
          lanes={[{ id: "ops", label: "Ops" }]}
          items={[{ id: "handoff", phaseId: "buy", laneId: "ops", label: "Handoff" }]}
          onItemSelect={onJourneyItemSelect}
        />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Plan" }));
    fireEvent.click(screen.getByRole("button", { name: "Request" }));
    fireEvent.click(screen.getByRole("button", { name: "Brief" }));
    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    fireEvent.click(screen.getByRole("button", { name: "Handoff" }));

    expect(onStepSelect).toHaveBeenCalled();
    expect(onMessageSelect).toHaveBeenCalled();
    expect(onTaskSelect).toHaveBeenCalled();
    expect(onTimelineSelect).toHaveBeenCalled();
    expect(onJourneyItemSelect).toHaveBeenCalled();
    expect(container.innerHTML).not.toContain("NaN");
    expect(container.querySelector('[data-slot="gantt-chart-today"]')).toBeTruthy();
  });
});
