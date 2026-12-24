use std::collections::{BTreeMap, BTreeSet};

use crate::error::DiagramLayoutError;
use crate::geometry::{DiagramBounds, DiagramPoint, points_bounds};
use crate::groups::{layout_local_group, place_groups};
use crate::model::{
    DiagramLayout, DiagramLayoutInput, PositionedDiagramGroup, PositionedDiagramNode,
    RoutedDiagramEdge,
};
use crate::ranks::ranks;
use crate::routing::route;
use crate::validation::validate;

const UNGROUPED: &str = "__diagrams_ungrouped__";

/// Computes deterministic layout and orthogonal routes for a validated graph.
pub fn layout_graph(input: DiagramLayoutInput) -> Result<DiagramLayout, DiagramLayoutError> {
    validate(&input)?;
    if input.nodes.is_empty() {
        return Ok(DiagramLayout {
            nodes: Vec::new(),
            edges: Vec::new(),
            groups: Vec::new(),
            bounds: DiagramBounds {
                x: 0.0,
                y: 0.0,
                width: input.options.padding * 2.0,
                height: input.options.padding * 2.0,
            },
        });
    }

    let node_groups = input
        .nodes
        .iter()
        .map(|node| {
            (
                node.id.clone(),
                node.group_id
                    .clone()
                    .unwrap_or_else(|| UNGROUPED.to_owned()),
            )
        })
        .collect::<BTreeMap<_, _>>();
    let mut group_ids = input
        .groups
        .iter()
        .map(|group| group.id.clone())
        .collect::<BTreeSet<_>>();
    if input.nodes.iter().any(|node| node.group_id.is_none()) {
        group_ids.insert(UNGROUPED.to_owned());
    }
    let group_ranks = ranks(
        &group_ids,
        input.edges.iter().filter_map(|edge| {
            let source = node_groups.get(&edge.source)?;
            let target = node_groups.get(&edge.target)?;
            (source != target).then(|| (source.clone(), target.clone()))
        }),
    );

    let mut local_groups = Vec::new();
    for group_id in &group_ids {
        let nodes = input
            .nodes
            .iter()
            .filter(|node| node_groups.get(&node.id) == Some(group_id))
            .cloned()
            .collect::<Vec<_>>();
        if nodes.is_empty() {
            continue;
        }
        let ids = nodes
            .iter()
            .map(|node| node.id.clone())
            .collect::<BTreeSet<_>>();
        let node_ranks = ranks(
            &ids,
            input
                .edges
                .iter()
                .filter(|&edge| ids.contains(&edge.source) && ids.contains(&edge.target))
                .map(|edge| (edge.source.clone(), edge.target.clone())),
        );
        local_groups.push(layout_local_group(
            group_id,
            nodes,
            &node_ranks,
            &input.options,
            group_id == UNGROUPED,
        ));
    }

    let origins = place_groups(&local_groups, &group_ranks, &input.options);
    let mut nodes = Vec::new();
    let mut groups = Vec::new();
    for group in local_groups {
        let origin = origins[&group.id];
        for mut node in group.nodes {
            node.x += origin.x;
            node.y += origin.y;
            nodes.push(node);
        }
        if !group.synthetic {
            groups.push(PositionedDiagramGroup {
                id: group.id,
                x: origin.x,
                y: origin.y,
                width: group.width,
                height: group.height,
            });
        }
    }
    nodes.sort_by(|left, right| left.id.cmp(&right.id));
    groups.sort_by(|left, right| left.id.cmp(&right.id));

    let by_id = nodes
        .iter()
        .map(|node| (node.id.as_str(), node))
        .collect::<BTreeMap<_, _>>();
    let edges = input
        .edges
        .iter()
        .enumerate()
        .map(|(index, edge)| {
            route(
                edge,
                by_id[edge.source.as_str()],
                by_id[edge.target.as_str()],
                index,
                input.options.edge_clearance,
            )
        })
        .collect::<Vec<_>>();
    let bounds = compute_bounds(&nodes, &groups, &edges, input.options.padding);

    Ok(DiagramLayout {
        nodes,
        edges,
        groups,
        bounds,
    })
}

fn compute_bounds(
    nodes: &[PositionedDiagramNode],
    groups: &[PositionedDiagramGroup],
    edges: &[RoutedDiagramEdge],
    padding: f64,
) -> DiagramBounds {
    let mut points = Vec::new();
    for node in nodes {
        points.push(DiagramPoint {
            x: node.x,
            y: node.y,
        });
        points.push(DiagramPoint {
            x: node.x + node.width,
            y: node.y + node.height,
        });
    }
    for group in groups {
        points.push(DiagramPoint {
            x: group.x,
            y: group.y,
        });
        points.push(DiagramPoint {
            x: group.x + group.width,
            y: group.y + group.height,
        });
    }
    for edge in edges {
        points.extend(edge.points.iter().copied());
    }
    points_bounds(&points).unwrap().expand(padding)
}
