import { useState } from "react";

import {
  StateMachineDiagram,
  type StateMachineState,
  type StateMachineTransition,
} from "@moritzbrantner/diagrams/state-machine-diagram";

const states: StateMachineState[] = [
  { id: "initial", label: "Start", kind: "initial", x: 0, y: 24 },
  { id: "draft", label: "Draft", description: "Author writes", x: 220, y: 0 },
  { id: "review", label: "In review", description: "Editor reads", x: 580, y: 0, tone: "accent" },
  { id: "published", label: "Published", x: 940, y: 0, tone: "success" },
  { id: "final", label: "End", kind: "final", x: 1010, y: 244 },
  { id: "changes", label: "Needs changes", x: 580, y: 220, tone: "warning" },
];

const transitions: StateMachineTransition[] = [
  { id: "create", source: "initial", target: "draft", event: "create" },
  { id: "submit", source: "draft", target: "review", event: "submit" },
  { id: "approve", source: "review", target: "published", event: "approve" },
  { id: "archive", source: "published", target: "final", event: "archive" },
  { id: "reject", source: "review", target: "changes", event: "reject", kind: "error" },
  { id: "revise", source: "changes", target: "draft", event: "revise" },
];

export default function ArticleStates() {
  const [selectedId, setSelectedId] = useState<string | null>("review");

  return (
    <StateMachineDiagram
      ariaLabel="Article state machine diagram"
      states={states}
      transitions={transitions}
      interactiveFeatures={{ pathHighlight: true, viewport: true }}
      selectedStateId={selectedId}
      onStateSelect={(state) => setSelectedId(state.id)}
      onStateDeselect={() => setSelectedId(null)}
    />
  );
}
