import {
  SwimlaneDiagram,
  type SwimlaneDiagramConnector,
  type SwimlaneDiagramLane,
  type SwimlaneDiagramStep,
} from "@moritzbrantner/diagrams/swimlane-diagram";

const lanes: SwimlaneDiagramLane[] = [
  { id: "customer", label: "Customer" },
  { id: "support", label: "Support" },
  { id: "warehouse", label: "Warehouse" },
];

const steps: SwimlaneDiagramStep[] = [
  { id: "ask", laneId: "customer", label: "Asks for a refund", status: "done", tone: "success" },
  { id: "send", laneId: "customer", label: "Sends the item back", x: 636, status: "pending" },
  { id: "check", laneId: "support", label: "Checks the order", status: "done", tone: "success" },
  { id: "label", laneId: "support", label: "Emails a label", status: "active", tone: "accent" },
  { id: "track", laneId: "support", label: "Tracks the parcel", status: "pending" },
  { id: "pay", laneId: "support", label: "Pays the money back", status: "pending" },
  { id: "inspect", laneId: "warehouse", label: "Inspects the item", x: 636, status: "pending" },
  { id: "restock", laneId: "warehouse", label: "Puts it on the shelf", x: 888, status: "pending" },
];

const connectors: SwimlaneDiagramConnector[] = [
  { id: "ask-check", source: "ask", target: "check" },
  { id: "check-label", source: "check", target: "label" },
  { id: "label-send", source: "label", target: "send", label: "label" },
  { id: "send-track", source: "send", target: "track" },
  { id: "track-inspect", source: "track", target: "inspect" },
  { id: "inspect-pay", source: "inspect", target: "pay", label: "intact" },
  { id: "inspect-restock", source: "inspect", target: "restock" },
];

export default function RefundProcess() {
  return (
    <SwimlaneDiagram
      ariaLabel="Refund swimlane diagram"
      lanes={lanes}
      steps={steps}
      connectors={connectors}
    />
  );
}
