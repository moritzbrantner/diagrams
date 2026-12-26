import { useState } from "react";

import { MindMap, type MindMapFlatNode } from "@moritzbrantner/diagrams/mind-map";

const nodes: MindMapFlatNode[] = [
  { id: "trip", label: "Summer trip", tone: "accent", x: 480, y: 200 },
  { id: "travel", label: "Getting there", parentId: "trip", x: 240, y: 60 },
  { id: "train", label: "Night train", parentId: "travel", x: 0, y: 0 },
  { id: "bikes", label: "Rent bikes there", parentId: "travel", x: 0, y: 120 },
  { id: "stay", label: "Staying", parentId: "trip", x: 240, y: 340 },
  { id: "cabin", label: "Cabin by the lake", parentId: "stay", x: 0, y: 280 },
  { id: "camping", label: "Two nights camping", parentId: "stay", x: 0, y: 400 },
  { id: "pack", label: "Packing", parentId: "trip", x: 720, y: 60 },
  { id: "rain", label: "Rain jackets", parentId: "pack", x: 960, y: 0 },
  { id: "maps", label: "Paper maps", parentId: "pack", x: 960, y: 120 },
  { id: "budget", label: "Budget", parentId: "trip", x: 720, y: 340 },
  { id: "tickets", label: "Tickets by May", parentId: "budget", x: 960, y: 280 },
  { id: "food", label: "Cook ourselves", parentId: "budget", x: 960, y: 400 },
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
