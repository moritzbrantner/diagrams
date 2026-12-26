import { Button } from "@moritzbrantner/ui";

import {
  DependencyGraph,
  type DependencyGraphEdge,
  type DependencyGraphNode,
} from "@moritzbrantner/diagrams/dependency-graph";
import {
  getDurableDiagramInteractionProps,
  useDiagramViewState,
} from "@moritzbrantner/diagrams/react";

const nodes: DependencyGraphNode[] = [
  { id: "shop", label: "Shop", group: "App", x: 0, y: 0 },
  { id: "admin", label: "Admin", group: "App", x: 0, y: 220 },
  { id: "diagrams", label: "Diagrams", group: "Package", version: "0.1", x: 310, y: 220 },
  { id: "ui", label: "UI", group: "Package", version: "1.1", x: 640, y: 0 },
  { id: "icons", label: "Icons", group: "Package", version: "1.7", x: 640, y: 220 },
  { id: "react", label: "React", group: "Framework", version: "19", x: 950, y: 110 },
];

const edges: DependencyGraphEdge[] = [
  { id: "shop-ui", source: "shop", target: "ui", label: "buttons", kind: "runtime" },
  { id: "admin-diagrams", source: "admin", target: "diagrams", label: "charts", kind: "runtime" },
  { id: "diagrams-ui", source: "diagrams", target: "ui", label: "styles", kind: "peer" },
  { id: "diagrams-icons", source: "diagrams", target: "icons", label: "icons", kind: "runtime" },
  { id: "ui-react", source: "ui", target: "react", label: "needs", kind: "peer" },
  { id: "icons-react", source: "icons", target: "react", label: "needs", kind: "peer" },
];

export default function PackageDependencies() {
  const [viewState, dispatch] = useDiagramViewState();
  const selected = viewState.highlightedElement;
  const selectedId = selected?.kind === "node" ? selected.id : null;
  const selectedNode = nodes.find((node) => node.id === selectedId);

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm" aria-live="polite" data-testid="dependency-impact-status">
          {selectedNode ? (
            <>Pinned: {selectedNode.label}</>
          ) : (
            "Select a package to see what depends on it."
          )}
        </p>
        <Button
          variant="outline"
          disabled={!selectedId}
          data-testid="dependency-clear-impact"
          onClick={() => dispatch({ type: "highlighted-element", element: null })}
        >
          Clear selection
        </Button>
      </div>
      <DependencyGraph
        {...getDurableDiagramInteractionProps(viewState, dispatch)}
        ariaLabel="Package dependency graph"
        nodes={nodes}
        edges={edges}
        showLegend
        selectedNodeId={selectedId}
        interactiveFeatures={{ pathHighlight: { mode: "incoming" }, viewport: true }}
        onNodeSelect={(node) =>
          dispatch({ type: "highlighted-element", element: { kind: "node", id: node.id } })
        }
        onNodeDeselect={() => dispatch({ type: "highlighted-element", element: null })}
      />
    </div>
  );
}
