import { Button } from "@moritzbrantner/ui";
import { useState, type ReactNode } from "react";

import { DecisionTree, type DecisionTreeNode } from "@moritzbrantner/diagrams/decision-tree";

const root: DecisionTreeNode = {
  id: "release-ready",
  label: "Release ready?",
  children: [
    {
      id: "ready-path",
      label: "Yes",
      tone: "success",
      target: {
        id: "risk-acceptable",
        label: "How risky is it?",
        children: [
          {
            id: "ship-path",
            label: "Low risk",
            tone: "success",
            target: { id: "ship", label: "Release to everyone", kind: "outcome", tone: "success" },
          },
          {
            id: "canary-path",
            label: "High risk",
            tone: "warning",
            target: { id: "canary", label: "Release to 5% first", kind: "action", tone: "warning" },
          },
        ],
      },
    },
    {
      id: "blocked-path",
      label: "No",
      tone: "warning",
      target: {
        id: "blocker-type",
        label: "What is missing?",
        children: [
          {
            id: "tests-path",
            label: "Tests",
            tone: "warning",
            target: {
              id: "fix-tests",
              label: "Fix failing tests",
              kind: "action",
              tone: "warning",
            },
          },
          {
            id: "dependencies-path",
            label: "Updates",
            tone: "warning",
            target: {
              id: "fix-dependencies",
              label: "Update dependencies",
              kind: "action",
              tone: "warning",
            },
          },
        ],
      },
    },
  ],
};

export default function ReleaseDecision() {
  const [endId, setEndId] = useState<string | null>("canary");

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm" aria-live="polite" data-testid="decision-trail-status">
          {endId ? <>Route ends at: {findLabel(root, endId)}</> : "No route selected."}
        </p>
        <Button
          variant="outline"
          disabled={!endId}
          data-testid="decision-clear-route"
          onClick={() => setEndId(null)}
        >
          Clear route
        </Button>
      </div>
      <DecisionTree
        ariaLabel="Release decision tree"
        root={root}
        interactiveFeatures={{ pathHighlight: { mode: "incoming" }, viewport: true }}
        selectedNodeId={endId}
        highlightedElement={endId ? { kind: "node", id: endId } : null}
        onBranchSelect={(branch) => setEndId(branch.target)}
      />
    </div>
  );
}

function findLabel(node: DecisionTreeNode, id: string): ReactNode {
  if (node.id === id) {
    return node.label;
  }

  for (const branch of node.children ?? []) {
    const label = branch.target ? findLabel(branch.target, id) : null;
    if (label) {
      return label;
    }
  }

  return null;
}
