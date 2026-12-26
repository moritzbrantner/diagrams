import { ProcessMap, type ProcessMapStepData } from "@moritzbrantner/diagrams/process-map";

const steps: ProcessMapStepData[] = [
  {
    id: "report",
    label: "Report",
    description: "Reader sends a correction.",
    meta: "Done",
    status: "done",
    tone: "success",
  },
  {
    id: "check",
    label: "Check",
    description: "Editor compares it with the source.",
    meta: "In progress",
    status: "active",
    tone: "accent",
  },
  {
    id: "correct",
    label: "Correct",
    description: "Author changes the article.",
    meta: "Next",
    status: "pending",
  },
  {
    id: "publish",
    label: "Publish",
    description: "New version goes online with a note.",
    meta: "Later",
    status: "pending",
  },
];

export default function CorrectionProcess() {
  return <ProcessMap aria-label="Article correction process" steps={steps} />;
}
