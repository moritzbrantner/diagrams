//! Checks that run before any computation, so the rest of the crate can rely on them.

use std::collections::BTreeSet;

use crate::error::DiagramLayoutError;
use crate::geometry::DiagramBounds;
use crate::model::DiagramLayoutInput;

pub(crate) fn validate(input: &DiagramLayoutInput) -> Result<(), DiagramLayoutError> {
    let options = &input.options;
    for (name, value) in [
        ("padding", options.padding),
        ("groupGap", options.group_gap),
        ("groupPadding", options.group_padding),
        ("groupTitleHeight", options.group_title_height),
        ("nodeGap", options.node_gap),
        ("rankGap", options.rank_gap),
        ("edgeClearance", options.edge_clearance),
    ] {
        if !value.is_finite() || value < 0.0 {
            return Err(DiagramLayoutError::new(format!(
                "{name} must be finite and non-negative"
            )));
        }
    }
    if options.max_nodes_per_rank == 0 {
        return Err(DiagramLayoutError::new(
            "maxNodesPerRank must be greater than zero",
        ));
    }

    let mut group_ids = BTreeSet::new();
    for group in &input.groups {
        if group.id.trim().is_empty() || !group_ids.insert(group.id.clone()) {
            return Err(DiagramLayoutError::new(
                "diagram group ids must be unique and non-empty",
            ));
        }
    }
    let mut node_ids = BTreeSet::new();
    for node in &input.nodes {
        if node.id.trim().is_empty() || !node_ids.insert(node.id.clone()) {
            return Err(DiagramLayoutError::new(
                "diagram node ids must be unique and non-empty",
            ));
        }
        if !node.width.is_finite()
            || node.width <= 0.0
            || !node.height.is_finite()
            || node.height <= 0.0
        {
            return Err(DiagramLayoutError::new(format!(
                "diagram node {} dimensions must be finite and positive",
                node.id
            )));
        }
        if node
            .group_id
            .as_ref()
            .is_some_and(|id| !group_ids.contains(id))
        {
            return Err(DiagramLayoutError::new(format!(
                "diagram node {} references an unknown group",
                node.id
            )));
        }
    }
    let mut edge_ids = BTreeSet::new();
    for edge in &input.edges {
        if edge.id.trim().is_empty() || !edge_ids.insert(edge.id.clone()) {
            return Err(DiagramLayoutError::new(
                "diagram edge ids must be unique and non-empty",
            ));
        }
        if !node_ids.contains(&edge.source) || !node_ids.contains(&edge.target) {
            return Err(DiagramLayoutError::new(format!(
                "diagram edge {} references an unknown node",
                edge.id
            )));
        }
    }
    Ok(())
}

pub(crate) fn validate_bounds(bounds: DiagramBounds, name: &str) -> Result<(), DiagramLayoutError> {
    if !bounds.x.is_finite()
        || !bounds.y.is_finite()
        || !bounds.width.is_finite()
        || !bounds.height.is_finite()
        || bounds.width < 0.0
        || bounds.height < 0.0
    {
        return Err(DiagramLayoutError::new(format!("invalid {name} bounds")));
    }
    Ok(())
}
