import { Button } from "@moritzbrantner/ui";
import { useState } from "react";

import {
  SequenceDiagram,
  type SequenceDiagramMessage,
  type SequenceDiagramParticipant,
} from "@moritzbrantner/diagrams/sequence-diagram";

const participants: SequenceDiagramParticipant[] = [
  { id: "client", label: "Browser", description: "Customer" },
  { id: "api", label: "API", description: "Gateway", tone: "accent" },
  { id: "orders", label: "Orders", description: "Service" },
  { id: "payments", label: "Payments", description: "Provider" },
];

const messages: SequenceDiagramMessage[] = [
  { id: "request", from: "client", to: "api", label: "POST /orders" },
  { id: "command", from: "api", to: "orders", label: "Create order", kind: "async" },
  { id: "authorize", from: "orders", to: "payments", label: "Authorize card" },
  { id: "approved", from: "payments", to: "orders", label: "Approved", kind: "return" },
  { id: "accepted", from: "orders", to: "api", label: "Order accepted", kind: "return" },
  { id: "response", from: "api", to: "client", label: "202 Accepted", kind: "return" },
];

export default function CheckoutSequence() {
  const [index, setIndex] = useState(0);
  const message = messages[index];

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <output className="text-sm" aria-live="polite" data-testid="sequence-playback-status">
          Step {index + 1} of {messages.length}: {message.label}
        </output>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={index === 0}
            data-testid="sequence-previous-step"
            onClick={() => setIndex(index - 1)}
          >
            Previous step
          </Button>
          <Button
            variant="outline"
            disabled={index === messages.length - 1}
            data-testid="sequence-next-step"
            onClick={() => setIndex(index + 1)}
          >
            Next step
          </Button>
        </div>
      </div>
      <SequenceDiagram
        ariaLabel="Checkout sequence diagram"
        participants={participants}
        messages={messages}
        interactiveFeatures={{ pathHighlight: true, viewport: true }}
        selectedMessageId={message.id}
        highlightedElement={{ kind: "edge", id: message.id }}
        onMessageSelect={(selected) => setIndex(messages.indexOf(selected))}
      />
    </div>
  );
}
