use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::error::DiagramLayoutError;
use crate::geometry::{DiagramBounds, points_bounds};
use crate::model::DiagramLayout;
use crate::validation::validate_bounds;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DiagramVisibilityQuery {
    pub viewport: DiagramBounds,
    #[serde(default = "default_overscan")]
    pub overscan: f64,
}

fn default_overscan() -> f64 {
    120.0
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DiagramVisibility {
    pub node_ids: Vec<String>,
    pub edge_ids: Vec<String>,
    pub group_ids: Vec<String>,
}

/// Returns only elements whose geometry can affect the viewport plus overscan.
pub fn query_visibility(
    layout: &DiagramLayout,
    query: DiagramVisibilityQuery,
) -> Result<DiagramVisibility, DiagramLayoutError> {
    validate_bounds(query.viewport, "viewport")?;
    if !query.overscan.is_finite() || query.overscan < 0.0 {
        return Err(DiagramLayoutError::new(
            "overscan must be finite and non-negative",
        ));
    }
    let viewport = query.viewport.expand(query.overscan);
    let node_ids = layout
        .nodes
        .iter()
        .filter(|node| node.bounds().intersects(viewport))
        .map(|node| node.id.clone())
        .collect::<Vec<_>>();
    let visible_nodes = node_ids.iter().cloned().collect::<BTreeSet<_>>();
    let edge_ids = layout
        .edges
        .iter()
        .filter(|edge| {
            visible_nodes.contains(&edge.source)
                || visible_nodes.contains(&edge.target)
                || points_bounds(&edge.points).is_some_and(|bounds| bounds.intersects(viewport))
        })
        .map(|edge| edge.id.clone())
        .collect();
    let group_ids = layout
        .groups
        .iter()
        .filter(|group| {
            DiagramBounds {
                x: group.x,
                y: group.y,
                width: group.width,
                height: group.height,
            }
            .intersects(viewport)
        })
        .map(|group| group.id.clone())
        .collect();

    Ok(DiagramVisibility {
        node_ids,
        edge_ids,
        group_ids,
    })
}
