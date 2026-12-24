import type { DiagramInteractiveProps } from "../diagram-utils";
import type * as React from "react";

export type UmlDiagramNodeVariant = "default" | "accent" | "muted" | "warning" | "danger";

export type UmlDiagramEdgeKind =
  | "association"
  | "aggregation"
  | "composition"
  | "dependency"
  | "inheritance"
  | "realization"
  | "transition";

export type UmlDiagramEdgeDirection = "forward" | "backward" | "both" | "none";

export type UmlDiagramKeyboardMode = "nodes" | "none";

export type UmlDiagramNodeActionPlacement = "inside-bottom-end" | "outside-top-end";

export type UmlDiagramPoint = {
  x: number;
  y: number;
};

export type UmlDiagramSection = {
  id?: string;
  label?: React.ReactNode;
  items: readonly React.ReactNode[];
};

export type UmlDiagramNode = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  annotation?: React.ReactNode;
  kind?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  variant?: UmlDiagramNodeVariant;
  sections?: readonly UmlDiagramSection[];
};

export type UmlDiagramEdge = {
  id: string;
  source: string;
  target: string;
  label?: React.ReactNode;
  sourceLabel?: React.ReactNode;
  targetLabel?: React.ReactNode;
  kind?: UmlDiagramEdgeKind;
  direction?: UmlDiagramEdgeDirection;
  points?: readonly UmlDiagramPoint[];
  className?: string;
};

export type PositionedUmlDiagramNode = UmlDiagramNode &
  Required<Pick<UmlDiagramNode, "x" | "y">> & {
    width: number;
    height: number;
  };

export type UmlDiagramBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type UmlDiagramProps = Omit<React.ComponentProps<"figure">, "children"> & {
  nodes: readonly UmlDiagramNode[];
  edges?: readonly UmlDiagramEdge[];
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  padding?: number;
  autoLayoutColumns?: number;
  selectedNodeId?: string | null;
  keyboardMode?: UmlDiagramKeyboardMode;
  focusedNodeId?: string | null;
  defaultFocusedNodeId?: string | null;
  onFocusedNodeIdChange?: (node: PositionedUmlDiagramNode | null) => void;
  nodeActionPlacement?: UmlDiagramNodeActionPlacement;
  getNodeDisabled?: (node: PositionedUmlDiagramNode) => boolean;
  renderNodeSelection?: (node: PositionedUmlDiagramNode) => React.ReactNode;
  nodeActions?:
    | readonly UmlDiagramNodeAction[]
    | ((node: PositionedUmlDiagramNode) => readonly UmlDiagramNodeAction[]);
  onNodeSelect?: (node: PositionedUmlDiagramNode) => void;
  onNodeDeselect?: () => void;
  onNodeActionSelect?: (action: UmlDiagramNodeAction, node: PositionedUmlDiagramNode) => void;
  renderNode?: (node: PositionedUmlDiagramNode) => React.ReactNode;
  renderEdge?: (edge: UmlDiagramEdge, context: UmlDiagramEdgeRenderContext) => React.ReactNode;
} & DiagramInteractiveProps<PositionedUmlDiagramNode, UmlDiagramEdge>;

export type UmlDiagramNodeAction = {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: (node: PositionedUmlDiagramNode) => void;
};

export type UmlDiagramEdgeRenderContext = {
  nodes: Map<string, PositionedUmlDiagramNode>;
  markerIds: UmlDiagramMarkerIds;
  edgeIndex: number;
  showLabels: boolean;
};

export type UmlClassKind = "class" | "abstract" | "interface" | "enum";

export type UmlClass = {
  id: string;
  name: React.ReactNode;
  stereotype?: React.ReactNode;
  kind?: UmlClassKind;
  attributes?: readonly React.ReactNode[];
  operations?: readonly React.ReactNode[];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  annotation?: React.ReactNode;
};

export type UmlClassRelationship = UmlDiagramEdge & {
  kind?: Exclude<UmlDiagramEdgeKind, "transition">;
};

export type UmlClassDiagramProps = Omit<UmlDiagramProps, "nodes" | "edges" | "renderNode"> & {
  classes: readonly UmlClass[];
  relationships?: readonly UmlClassRelationship[];
};

export type UmlStateKind = "state" | "initial" | "final" | "choice" | "history" | "fork" | "join";

export type UmlState = {
  id: string;
  label?: React.ReactNode;
  kind?: UmlStateKind;
  activities?: readonly React.ReactNode[];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  annotation?: React.ReactNode;
};

export type UmlStateTransition = UmlDiagramEdge & {
  kind?: "transition" | "dependency";
};

export type UmlStateDiagramProps = Omit<UmlDiagramProps, "nodes" | "edges" | "renderNode"> & {
  states: readonly UmlState[];
  transitions?: readonly UmlStateTransition[];
};

export type UmlDiagramMarkerIds = {
  arrow: string;
  diamond: string;
  filledDiamond: string;
  triangle: string;
};
