import { useState } from "react";

import {
  RelationshipMap,
  type RelationshipMapEdge,
  type RelationshipMapNode,
} from "@moritzbrantner/diagrams/relationship-map";

const nodes: RelationshipMapNode[] = [
  { id: "residents", label: "Residents", description: "Use the park", group: "Public", x: 0, y: 0 },
  { id: "school", label: "School", description: "Next door", group: "Public", x: 0, y: 240 },
  {
    id: "council",
    label: "City council",
    description: "Decides and pays",
    group: "City",
    x: 370,
    y: 120,
    tone: "accent",
  },
  {
    id: "planner",
    label: "Park planner",
    description: "Draws the plan",
    group: "City",
    x: 740,
    y: 0,
    tone: "success",
  },
  {
    id: "builder",
    label: "Builder",
    description: "Carries it out",
    group: "Contractor",
    x: 740,
    y: 240,
    tone: "warning",
  },
];

const edges: RelationshipMapEdge[] = [
  { id: "residents-council", source: "residents", target: "council", label: "petition" },
  { id: "school-council", source: "school", target: "council", label: "advises" },
  { id: "council-planner", source: "council", target: "planner", label: "hires" },
  { id: "council-builder", source: "council", target: "builder", label: "pays", kind: "risk" },
  { id: "planner-builder", source: "planner", target: "builder", label: "instructs" },
];

export default function ParkStakeholders() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <RelationshipMap
      ariaLabel="Park renewal relationship map"
      nodes={nodes}
      edges={edges}
      interactiveFeatures={{
        edgeInspector: true,
        pathHighlight: true,
        search: true,
        viewport: true,
      }}
      selectedNodeId={selectedId}
      onNodeSelect={(node) => setSelectedId(node.id)}
      onNodeDeselect={() => setSelectedId(null)}
    />
  );
}
