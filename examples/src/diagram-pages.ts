export type DiagramPage = {
  slug: string;
  /** Name in lists and browser tabs. */
  label: string;
  /** Page heading. */
  title: string;
  /** Exported component, which is also the name of its page in the API reference. */
  component: string;
  /** One line on when to choose this diagram. */
  description: string;
  /** What the example shows, for people who cannot see the drawing. */
  summary: string;
  /** What can be done with this example besides moving and zooming. */
  hints: readonly string[];
};

export const siteUrl = "https://moritzbrantner.github.io/diagrams/";
export const repositoryUrl = "https://github.com/moritzbrantner/diagrams";

export const diagramPages = [
  {
    slug: "architecture-diagram",
    label: "Architecture Diagram",
    title: "Architecture diagram",
    component: "ArchitectureDiagram",
    description:
      "Use it to show which services, databases and outside systems exist and which of them talk to each other.",
    summary:
      "Customers reach the shop through a gateway. It calls the catalog, which reads a search cache, and the orders service, which writes to its database and asks an outside company to authorize payments.",
    hints: ["Select a service to highlight everything it calls."],
  },
  {
    slug: "decision-tree",
    label: "Decision Tree",
    title: "Decision tree",
    component: "DecisionTree",
    description: "Use it when answers to a few questions lead to one of several outcomes.",
    summary:
      "A release is either ready or not. A ready one goes to everyone if the risk is low and to 5% of users first if it is high. Otherwise failing tests are fixed or dependencies are updated.",
    hints: ["Select the label on a branch to highlight the route that leads there."],
  },
  {
    slug: "dependency-graph",
    label: "Dependency Graph",
    title: "Dependency graph",
    component: "DependencyGraph",
    description:
      "Use it to see what a package, module or team needs, and what breaks if it goes away.",
    summary:
      "The shop needs UI. The admin app needs Diagrams, which needs UI and Icons. UI and Icons both need React.",
    hints: ["Select a package to highlight everything that depends on it."],
  },
  {
    slug: "entity-relationship-diagram",
    label: "Entity Relationship Diagram",
    title: "Entity relationship diagram",
    component: "EntityRelationshipDiagram",
    description: "Use it to describe database tables, their columns and keys, and how rows relate.",
    summary:
      "A customer places any number of orders. An order contains one or more order lines, and each line refers to one product.",
    hints: [],
  },
  {
    slug: "gantt-chart",
    label: "Gantt Chart",
    title: "Gantt chart",
    component: "GanttChart",
    description: "Use it to plan work with a start, an end and progress on a calendar.",
    summary:
      "Six tasks lead to a website launch between 19 and 21 May 2026. Content and design are done, building is about half done, and the marker shows 1 May as today.",
    hints: [],
  },
  {
    slug: "journey-map",
    label: "Journey Map",
    title: "Journey map",
    component: "JourneyMap",
    description:
      "Use it to follow one person through phases and mark where things go well or badly.",
    summary:
      "A customer discovers, compares, buys and uses a bike. Missing delivery times and a nine-day wait are the two bad moments.",
    hints: [],
  },
  {
    slug: "mind-map",
    label: "Mind Map",
    title: "Mind map",
    component: "MindMap",
    description: "Use it to collect ideas around one topic.",
    summary:
      "A summer trip branches into getting there, staying, packing and budget, with two or more ideas on each branch.",
    hints: ["Use Hide and Show on a node to fold its branch."],
  },
  {
    slug: "org-chart",
    label: "Org Chart",
    title: "Organization chart",
    component: "OrgChart",
    description: "Use it to show who reports to whom, or how a team is split up.",
    summary:
      "A festival lead heads two teams: program, with stage and artist care, and site, with safety and catering.",
    hints: ["Use the arrow on a card to open or close its team, and select a card to mark it."],
  },
  {
    slug: "process-map",
    label: "Process Map",
    title: "Process map",
    component: "ProcessMap",
    description: "Use it for a short sequence of steps where the current status matters.",
    summary:
      "A correction is reported, checked, made and published. The report is done and the check is in progress.",
    hints: [],
  },
  {
    slug: "relationship-map",
    label: "Relationship Map",
    title: "Relationship map",
    component: "RelationshipMap",
    description: "Use it to show who influences whom when there is no strict hierarchy.",
    summary:
      "Residents and a school influence the city council. The council hires a planner and pays a builder, and the planner instructs the builder.",
    hints: [
      "Point at a party to highlight its connections, select a connection for details, or search by name.",
    ],
  },
  {
    slug: "sequence-diagram",
    label: "Sequence Diagram",
    title: "Sequence diagram",
    component: "SequenceDiagram",
    description: "Use it to show in which order parts of a system send messages to each other.",
    summary:
      "The browser posts an order to the API, which passes it to the orders service. That service has the card authorized by the payment provider, and the confirmation travels back to the browser.",
    hints: ["Select a message, or use Previous step and Next step, to follow the request."],
  },
  {
    slug: "state-machine-diagram",
    label: "State Machine Diagram",
    title: "State machine diagram",
    component: "StateMachineDiagram",
    description: "Use it when something can only be in one state at a time and events move it on.",
    summary:
      "An article starts as a draft and is submitted for review. It is approved and published, or it needs changes and returns to draft. Published articles are archived in the end.",
    hints: ["Select a state to mark it, or point at one to highlight its transitions."],
  },
  {
    slug: "swimlane-diagram",
    label: "Swimlane Diagram",
    title: "Swimlane diagram",
    component: "SwimlaneDiagram",
    description: "Use it for a process that passes between several people or teams.",
    summary:
      "A customer asks for a refund. Support checks the order and emails a label, the customer sends the item back, the warehouse inspects it, and support pays the money back.",
    hints: [],
  },
  {
    slug: "timeline-diagram",
    label: "Timeline Diagram",
    title: "Timeline diagram",
    component: "TimelineDiagram",
    description: "Use it to place a handful of events on a line of dates.",
    summary:
      "Five dates of a conference in 2026: the call for talks opens on 2 February and closes on 16 March, the program is online on 13 April, early tickets end on 18 May, and the conference is on 22 June.",
    hints: [],
  },
  {
    slug: "uml-diagram",
    label: "UML Diagram",
    title: "UML class diagram",
    component: "UmlClassDiagram",
    description:
      "Use it to show classes with their attributes and operations, and how they relate.",
    summary:
      "An order contains order lines and is paid by something that implements the payment interface. Card payment is one such implementation.",
    hints: [],
  },
] as const satisfies DiagramPage[];
