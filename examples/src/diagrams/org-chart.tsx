import { useState } from "react";

import { OrgChart, type OrgChartNodeData } from "@moritzbrantner/diagrams/org-chart";

const nodes: OrgChartNodeData[] = [
  {
    id: "lead",
    label: "Festival lead",
    description: "Dates, budget and contracts",
    children: [
      {
        id: "program",
        label: "Program",
        description: "Books artists",
        children: [
          { id: "stage", label: "Stage", description: "Sound and light" },
          { id: "artists", label: "Artist care", description: "Travel and rooms" },
        ],
      },
      {
        id: "site",
        label: "Site",
        description: "Builds and runs the grounds",
        children: [
          { id: "safety", label: "Safety", description: "Entry and first aid" },
          { id: "catering", label: "Catering", description: "Food and drinks" },
        ],
      },
    ],
  },
];

export default function FestivalTeam() {
  const [selectedId, setSelectedId] = useState<string | null>("program");

  return (
    <OrgChart
      nodes={nodes}
      defaultExpandedDepth={2}
      selectedNodeId={selectedId}
      onNodeSelect={(node) => setSelectedId(node.id)}
    />
  );
}
