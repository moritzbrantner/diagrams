//! Input and output of the layout. The field names are the wire format of the WASM runtime.

use serde::{Deserialize, Serialize};

use crate::geometry::{DiagramBounds, DiagramPoint};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum LayoutDirection {
    LeftToRight,
    TopToBottom,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DiagramLayoutNodeInput {
    pub id: String,
    pub width: f64,
    pub height: f64,
    #[serde(default)]
    pub group_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DiagramLayoutEdgeInput {
    pub id: String,
    pub source: String,
    pub target: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DiagramLayoutGroupInput {
    pub id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct DiagramLayoutOptions {
    pub group_direction: LayoutDirection,
    pub node_direction: LayoutDirection,
    pub padding: f64,
    pub group_gap: f64,
    pub group_padding: f64,
    pub group_title_height: f64,
    pub node_gap: f64,
    pub rank_gap: f64,
    pub edge_clearance: f64,
    pub max_nodes_per_rank: usize,
}

impl Default for DiagramLayoutOptions {
    fn default() -> Self {
        Self {
            group_direction: LayoutDirection::LeftToRight,
            node_direction: LayoutDirection::TopToBottom,
            padding: 32.0,
            group_gap: 96.0,
            group_padding: 36.0,
            group_title_height: 28.0,
            node_gap: 40.0,
            rank_gap: 112.0,
            edge_clearance: 16.0,
            max_nodes_per_rank: 8,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DiagramLayoutInput {
    pub nodes: Vec<DiagramLayoutNodeInput>,
    #[serde(default)]
    pub edges: Vec<DiagramLayoutEdgeInput>,
    #[serde(default)]
    pub groups: Vec<DiagramLayoutGroupInput>,
    #[serde(default)]
    pub options: DiagramLayoutOptions,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PositionedDiagramNode {
    pub id: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group_id: Option<String>,
}

impl PositionedDiagramNode {
    pub(crate) fn bounds(&self) -> DiagramBounds {
        DiagramBounds {
            x: self.x,
            y: self.y,
            width: self.width,
            height: self.height,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PositionedDiagramGroup {
    pub id: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RoutedDiagramEdge {
    pub id: String,
    pub source: String,
    pub target: String,
    pub points: Vec<DiagramPoint>,
    pub label_point: DiagramPoint,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DiagramLayout {
    pub nodes: Vec<PositionedDiagramNode>,
    pub edges: Vec<RoutedDiagramEdge>,
    pub groups: Vec<PositionedDiagramGroup>,
    pub bounds: DiagramBounds,
}
