import {
  JourneyMap,
  type JourneyMapPhase,
  type JourneyMapTouchpoint,
} from "@moritzbrantner/diagrams/journey-map";

const phases: JourneyMapPhase[] = [
  { id: "discover", label: "Discover", description: "Looks for a new bike" },
  { id: "compare", label: "Compare", description: "Narrows it down to two" },
  { id: "buy", label: "Buy", description: "Orders online", tone: "accent" },
  { id: "use", label: "Use", description: "First weeks on the road" },
];

const touchpoints: JourneyMapTouchpoint[] = [
  { id: "ad", phaseId: "discover", label: "Sees an ad", sentiment: "neutral", owner: "Marketing" },
  {
    id: "guide",
    phaseId: "discover",
    label: "Reads the size guide",
    sentiment: "positive",
    owner: "Content",
  },
  {
    id: "filter",
    phaseId: "compare",
    label: "Filters by height",
    sentiment: "positive",
    owner: "Shop",
  },
  {
    id: "delivery",
    phaseId: "compare",
    label: "Cannot find delivery times",
    sentiment: "negative",
    owner: "Shop",
  },
  { id: "pay", phaseId: "buy", label: "Pays in one step", sentiment: "positive", owner: "Shop" },
  {
    id: "wait",
    phaseId: "buy",
    label: "Waits nine days",
    sentiment: "negative",
    owner: "Logistics",
  },
  {
    id: "assemble",
    phaseId: "use",
    label: "Assembles the bike",
    sentiment: "neutral",
    owner: "Support",
  },
  {
    id: "service",
    phaseId: "use",
    label: "Books a free check",
    sentiment: "positive",
    owner: "Workshop",
  },
];

export default function BikePurchaseJourney() {
  return <JourneyMap ariaLabel="Bike purchase journey" phases={phases} touchpoints={touchpoints} />;
}
