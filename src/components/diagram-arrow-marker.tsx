import type { DiagramDirection } from "../diagram-types";

/** The arrow head shared by directed edges. Reference it with `getArrowMarkerProps`. */
export function DiagramArrowMarker({ id }: { id: string }) {
  return (
    <defs>
      <marker
        id={id}
        markerWidth="10"
        markerHeight="10"
        markerUnits="userSpaceOnUse"
        refX="10"
        refY="5"
        orient="auto-start-reverse"
        viewBox="0 0 10 10"
      >
        <path d="M 0 0 L 10 5 L 0 10 z" className="fill-current text-muted-foreground" />
      </marker>
    </defs>
  );
}

export function getArrowMarkerProps(direction: DiagramDirection = "forward", markerId: string) {
  const markerUrl = `url(#${markerId})`;

  return {
    markerStart: direction === "backward" || direction === "both" ? markerUrl : undefined,
    markerEnd: direction === "forward" || direction === "both" ? markerUrl : undefined,
  };
}
