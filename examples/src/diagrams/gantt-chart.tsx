import { GanttChart, type GanttChartTask } from "@moritzbrantner/diagrams/gantt-chart";

const tasks: GanttChartTask[] = [
  {
    id: "content",
    label: "Content plan",
    description: "Pages and texts",
    startDate: "2026-04-01",
    endDate: "2026-04-09",
    progress: 1,
    tone: "success",
  },
  {
    id: "design",
    label: "Design",
    description: "Layouts and styles",
    startDate: "2026-04-07",
    endDate: "2026-04-20",
    progress: 1,
    tone: "success",
  },
  {
    id: "build",
    label: "Build pages",
    description: "Templates and forms",
    startDate: "2026-04-16",
    endDate: "2026-05-08",
    progress: 0.55,
  },
  {
    id: "migrate",
    label: "Move content",
    description: "Old site to new",
    startDate: "2026-04-27",
    endDate: "2026-05-13",
    progress: 0.2,
    tone: "warning",
  },
  {
    id: "test",
    label: "Test",
    description: "Browsers and phones",
    startDate: "2026-05-08",
    endDate: "2026-05-19",
    progress: 0,
  },
  {
    id: "launch",
    label: "Launch",
    description: "Switch the domain",
    startDate: "2026-05-19",
    endDate: "2026-05-21",
    earliestStartDate: "2026-05-18",
    deadlineDate: "2026-05-26",
    progress: 0,
    tone: "accent",
  },
];

export default function WebsiteRelaunch() {
  return (
    <GanttChart
      ariaLabel="Website relaunch schedule"
      caption="The faded part of a bar is the work that is already done."
      tasks={tasks}
      startDate="2026-04-01"
      endDate="2026-05-31"
      todayDate="2026-05-01"
    />
  );
}
