import type * as React from "react";

export type OrgChartNodeData = {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  avatar?: React.ReactNode;
  children?: OrgChartNodeData[];
};

export type OrgChartVisibleNode = {
  node: OrgChartNodeData;
  depth: number;
  index: number;
  siblingCount: number;
  parentNode?: OrgChartNodeData;
  path: string[];
};

export function collectExpandableNodeIds(
  nodes: readonly OrgChartNodeData[],
  maxDepth = Number.POSITIVE_INFINITY,
  depth = 0,
) {
  const expandedNodeIds: string[] = [];

  for (const node of nodes) {
    if (node.children?.length && depth < maxDepth) {
      expandedNodeIds.push(node.id);
      expandedNodeIds.push(...collectExpandableNodeIds(node.children, maxDepth, depth + 1));
    }
  }

  return expandedNodeIds;
}

export function findOrgChartNode(
  nodes: readonly OrgChartNodeData[],
  nodeId: string,
): { node: OrgChartNodeData; path: string[] } | null {
  for (const node of nodes) {
    if (node.id === nodeId) {
      return { node, path: [node.id] };
    }

    if (node.children?.length) {
      const childMatch = findOrgChartNode(node.children, nodeId);

      if (childMatch) {
        return { node: childMatch.node, path: [node.id, ...childMatch.path] };
      }
    }
  }

  return null;
}

export function getVisibleOrgChartNodes(
  nodes: readonly OrgChartNodeData[],
  expandedIds: ReadonlySet<string>,
): OrgChartVisibleNode[] {
  const visibleNodes: OrgChartVisibleNode[] = [];

  function visit(
    currentNodes: readonly OrgChartNodeData[],
    depth: number,
    parentNode: OrgChartNodeData | undefined,
    parentPath: string[],
  ) {
    currentNodes.forEach((node, index) => {
      const path = [...parentPath, node.id];

      visibleNodes.push({
        node,
        depth,
        index,
        siblingCount: currentNodes.length,
        parentNode,
        path,
      });

      if (node.children?.length && expandedIds.has(node.id)) {
        visit(node.children, depth + 1, node, path);
      }
    });
  }

  visit(nodes, 0, undefined, []);

  return visibleNodes;
}

export function insertOrgChartNode(
  nodes: readonly OrgChartNodeData[],
  parentNodeId: string | null,
  node: OrgChartNodeData,
): OrgChartNodeData[] {
  if (parentNodeId == null) {
    return [...nodes, node];
  }

  return nodes.map((currentNode) => {
    if (currentNode.id === parentNodeId) {
      return {
        ...currentNode,
        children: [...(currentNode.children ?? []), node],
      };
    }

    if (!currentNode.children?.length) {
      return currentNode;
    }

    return {
      ...currentNode,
      children: insertOrgChartNode(currentNode.children, parentNodeId, node),
    };
  });
}

export function updateOrgChartNode(
  nodes: readonly OrgChartNodeData[],
  nodeId: string,
  updater: (node: OrgChartNodeData) => OrgChartNodeData,
): OrgChartNodeData[] {
  return nodes.map((node) => {
    if (node.id === nodeId) {
      return updater(node);
    }

    if (!node.children?.length) {
      return node;
    }

    return {
      ...node,
      children: updateOrgChartNode(node.children, nodeId, updater),
    };
  });
}

export function removeOrgChartNode(
  nodes: readonly OrgChartNodeData[],
  nodeId: string,
): OrgChartNodeData[] {
  return nodes
    .filter((node) => node.id !== nodeId)
    .map((node) =>
      node.children?.length
        ? {
            ...node,
            children: removeOrgChartNode(node.children, nodeId),
          }
        : node,
    );
}
