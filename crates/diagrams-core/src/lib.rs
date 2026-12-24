//! Renderer-independent computation for interactive diagrams.
//!
//! This crate owns validation, deterministic grouped layout, orthogonal routes,
//! bounds, and viewport visibility. Renderers consume this geometry rather than
//! inventing their own layout semantics.

mod error;
mod geometry;
mod groups;
mod layout;
mod model;
mod ranks;
mod routing;
#[cfg(test)]
mod tests;
mod validation;
mod visibility;

pub use error::DiagramLayoutError;
pub use geometry::{DiagramBounds, DiagramPoint};
pub use layout::layout_graph;
pub use model::{
    DiagramLayout, DiagramLayoutEdgeInput, DiagramLayoutGroupInput, DiagramLayoutInput,
    DiagramLayoutNodeInput, DiagramLayoutOptions, LayoutDirection, PositionedDiagramGroup,
    PositionedDiagramNode, RoutedDiagramEdge,
};
pub use visibility::{DiagramVisibility, DiagramVisibilityQuery, query_visibility};
