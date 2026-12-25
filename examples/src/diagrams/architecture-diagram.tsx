import { Button } from "@moritzbrantner/ui";
import { useState } from "react";

import {
  ArchitectureDiagram,
  type ArchitectureDiagramBoundary,
  type ArchitectureDiagramConnection,
  type ArchitectureDiagramNode,
} from "@moritzbrantner/diagrams/architecture-diagram";

const boundaries: ArchitectureDiagramBoundary[] = [
  { id: "platform", label: "Our platform" },
  { id: "external", label: "Other companies" },
];

const nodes: ArchitectureDiagramNode[] = [
  { id: "gateway", label: "Gateway", kind: "gateway", boundaryId: "platform" },
  { id: "catalog", label: "Catalog", kind: "service", boundaryId: "platform" },
  { id: "orders-arch", label: "Orders", kind: "service", boundaryId: "platform", tone: "accent" },
  { id: "cache", label: "Search cache", kind: "cache", boundaryId: "platform" },
  { id: "db", label: "Orders DB", kind: "database", boundaryId: "platform" },
  { id: "payments", label: "Payments", kind: "external", boundaryId: "external" },
];

const connections: ArchitectureDiagramConnection[] = [
  { id: "gateway-catalog", source: "gateway", target: "catalog", label: "browse" },
  { id: "gateway-orders", source: "gateway", target: "orders-arch", label: "check out" },
  { id: "catalog-cache", source: "catalog", target: "cache", label: "reads", kind: "data" },
  { id: "orders-db", source: "orders-arch", target: "db", label: "writes", kind: "data" },
  {
    id: "orders-payments",
    source: "orders-arch",
    target: "payments",
    label: "authorize",
    kind: "risk",
  },
];

export default function ShopArchitecture() {
  const [selectedId, setSelectedId] = useState<string | null>("orders-arch");
  const selected = nodes.find((node) => node.id === selectedId);

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm" aria-live="polite">
          {selected ? <>Pinned: {selected.label}</> : "No service pinned."}
        </p>
        <Button
          variant="outline"
          disabled={!selectedId}
          data-testid="architecture-clear-impact"
          onClick={() => setSelectedId(null)}
        >
          Clear selection
        </Button>
      </div>
      <ArchitectureDiagram
        ariaLabel="Online shop architecture"
        nodes={nodes}
        connections={connections}
        boundaries={boundaries}
        interactiveFeatures={{ pathHighlight: { mode: "outgoing" }, viewport: true }}
        selectedNodeId={selectedId}
        highlightedElement={selectedId ? { kind: "node", id: selectedId } : null}
        onNodeSelect={(node) => setSelectedId((current) => (current === node.id ? null : node.id))}
        onNodeDeselect={() => setSelectedId(null)}
      />
    </div>
  );
}
