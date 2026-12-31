import { useState } from "react";

import { MindMap, type MindMapFlatNode } from "@moritzbrantner/diagrams/mind-map";

const nodes: MindMapFlatNode[] = [
  { id: "trip", label: "Summer trip", tone: "accent" },
  { id: "travel", label: "Getting there", parentId: "trip" },
  { id: "train", label: "Night train", parentId: "travel" },
  { id: "bikes", label: "Rent bikes there", parentId: "travel" },
  { id: "stay", label: "Staying", parentId: "trip" },
  { id: "cabin", label: "Cabin by the lake", parentId: "stay" },
  { id: "camping", label: "Two nights camping", parentId: "stay" },
  { id: "pack", label: "Packing", parentId: "trip" },
  { id: "rain", label: "Rain jackets", parentId: "pack" },
  { id: "maps", label: "Paper maps", parentId: "pack" },
  { id: "budget", label: "Budget", parentId: "trip" },
  { id: "tickets", label: "Tickets by May", parentId: "budget" },
  { id: "food", label: "Cook ourselves", parentId: "budget" },
];

export default function TripIdeas() {
  const [expandedIds, setExpandedIds] = useState(nodes.map((node) => node.id));

  return (
    <MindMap
      ariaLabel="Summer trip mind map"
      nodes={nodes}
      expandedNodeIds={expandedIds}
      onExpandedNodeIdsChange={setExpandedIds}
    />
  );
}
