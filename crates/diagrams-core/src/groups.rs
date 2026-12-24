//! Positions nodes inside their group and groups next to each other.

use std::collections::BTreeMap;

use crate::geometry::DiagramPoint;
use crate::model::{
    DiagramLayoutNodeInput, DiagramLayoutOptions, LayoutDirection, PositionedDiagramNode,
};

#[derive(Debug)]
pub(crate) struct LocalGroup {
    pub(crate) id: String,
    pub(crate) synthetic: bool,
    pub(crate) nodes: Vec<PositionedDiagramNode>,
    pub(crate) width: f64,
    pub(crate) height: f64,
}

pub(crate) fn layout_local_group(
    id: &str,
    nodes: Vec<DiagramLayoutNodeInput>,
    ranks: &BTreeMap<String, usize>,
    options: &DiagramLayoutOptions,
    synthetic: bool,
) -> LocalGroup {
    let mut rows = BTreeMap::<usize, Vec<DiagramLayoutNodeInput>>::new();
    for node in nodes {
        rows.entry(ranks[&node.id]).or_default().push(node);
    }
    for row in rows.values_mut() {
        row.sort_by(|left, right| left.id.cmp(&right.id));
    }

    let title = if synthetic {
        0.0
    } else {
        options.group_title_height
    };
    let mut primary = options.group_padding + title;
    let mut max_cross: f64 = 0.0;
    let mut positioned = Vec::new();
    for row in rows.values() {
        for lane in row.chunks(options.max_nodes_per_rank) {
            let lane_primary = lane
                .iter()
                .map(|node| primary_size(node.width, node.height, options.node_direction))
                .fold(0.0, f64::max);
            let lane_cross = lane
                .iter()
                .map(|node| cross_size(node.width, node.height, options.node_direction))
                .sum::<f64>()
                + options.node_gap * lane.len().saturating_sub(1) as f64;
            max_cross = max_cross.max(lane_cross);
            let mut cross = options.group_padding;
            for node in lane {
                let offset = (lane_primary
                    - primary_size(node.width, node.height, options.node_direction))
                    / 2.0;
                let (x, y) = xy(primary + offset, cross, options.node_direction);
                positioned.push(PositionedDiagramNode {
                    id: node.id.clone(),
                    x,
                    y,
                    width: node.width,
                    height: node.height,
                    group_id: node.group_id.clone(),
                });
                cross +=
                    cross_size(node.width, node.height, options.node_direction) + options.node_gap;
            }
            primary += lane_primary + options.rank_gap;
        }
    }
    primary -= options.rank_gap;
    let content_primary = (primary - options.group_padding - title).max(0.0);
    let (width, height) = xy(
        content_primary + options.group_padding * 2.0 + title,
        max_cross + options.group_padding * 2.0,
        options.node_direction,
    );
    LocalGroup {
        id: id.to_owned(),
        synthetic,
        nodes: positioned,
        width,
        height,
    }
}

pub(crate) fn place_groups(
    groups: &[LocalGroup],
    ranks: &BTreeMap<String, usize>,
    options: &DiagramLayoutOptions,
) -> BTreeMap<String, DiagramPoint> {
    let mut columns = BTreeMap::<usize, Vec<&LocalGroup>>::new();
    for group in groups {
        columns.entry(ranks[&group.id]).or_default().push(group);
    }
    for column in columns.values_mut() {
        column.sort_by(|left, right| left.id.cmp(&right.id));
    }
    let sizes = columns
        .iter()
        .map(|(rank, column)| {
            let primary = column
                .iter()
                .map(|group| primary_size(group.width, group.height, options.group_direction))
                .fold(0.0, f64::max);
            let cross = column
                .iter()
                .map(|group| cross_size(group.width, group.height, options.group_direction))
                .sum::<f64>()
                + options.group_gap * column.len().saturating_sub(1) as f64;
            (*rank, (primary, cross))
        })
        .collect::<BTreeMap<_, _>>();
    let max_cross = sizes.values().map(|(_, cross)| *cross).fold(0.0, f64::max);
    let mut primary = options.padding;
    let mut result = BTreeMap::new();
    for (rank, column) in columns {
        let (column_primary, column_cross) = sizes[&rank];
        let mut cross = options.padding + (max_cross - column_cross) / 2.0;
        for group in column {
            let offset = (column_primary
                - primary_size(group.width, group.height, options.group_direction))
                / 2.0;
            let (x, y) = xy(primary + offset, cross, options.group_direction);
            result.insert(group.id.clone(), DiagramPoint { x, y });
            cross +=
                cross_size(group.width, group.height, options.group_direction) + options.group_gap;
        }
        primary += column_primary + options.group_gap;
    }
    result
}

fn primary_size(width: f64, height: f64, direction: LayoutDirection) -> f64 {
    match direction {
        LayoutDirection::LeftToRight => width,
        LayoutDirection::TopToBottom => height,
    }
}

fn cross_size(width: f64, height: f64, direction: LayoutDirection) -> f64 {
    match direction {
        LayoutDirection::LeftToRight => height,
        LayoutDirection::TopToBottom => width,
    }
}

fn xy(primary: f64, cross: f64, direction: LayoutDirection) -> (f64, f64) {
    match direction {
        LayoutDirection::LeftToRight => (primary, cross),
        LayoutDirection::TopToBottom => (cross, primary),
    }
}
