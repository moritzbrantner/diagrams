import type { DiagramTone } from "../../diagram-types";
import type * as React from "react";

export type MindMapFlatNode = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  parentId?: string;
  x?: number;
  y?: number;
  tone?: DiagramTone;
};

export type MindMapLayout = "radial" | "tree";

export type PositionedMindMapNode = MindMapFlatNode & {
  x: number;
  y: number;
  width: number;
  height: number;
};
