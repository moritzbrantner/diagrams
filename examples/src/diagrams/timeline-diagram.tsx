import {
  TimelineDiagram,
  type TimelineDiagramItem,
} from "@moritzbrantner/diagrams/timeline-diagram";

const items: TimelineDiagramItem[] = [
  { id: "call", date: "2026-02-02", label: "Call for talks opens", kind: "milestone" },
  { id: "close", date: "2026-03-16", label: "Call closes", meta: "Deadline", kind: "deadline" },
  { id: "program", date: "2026-04-13", label: "Program is online", kind: "release" },
  {
    id: "tickets",
    date: "2026-05-18",
    label: "Early tickets end",
    meta: "Deadline",
    kind: "deadline",
    tone: "warning",
  },
  { id: "conference", date: "2026-06-22", label: "Conference", kind: "event", tone: "success" },
];

export default function ConferenceTimeline() {
  return <TimelineDiagram ariaLabel="Conference timeline" items={items} />;
}
