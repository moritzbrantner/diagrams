//! Orthogonal routes between positioned nodes.

use crate::geometry::DiagramPoint;
use crate::model::{DiagramLayoutEdgeInput, PositionedDiagramNode, RoutedDiagramEdge};

pub(crate) fn route(
    edge: &DiagramLayoutEdgeInput,
    source: &PositionedDiagramNode,
    target: &PositionedDiagramNode,
    index: usize,
    clearance: f64,
) -> RoutedDiagramEdge {
    let source_center = center(source);
    let target_center = center(target);
    let points = if source.id == target.id {
        let offset = clearance + 24.0 + (index % 4) as f64 * 8.0;
        vec![
            DiagramPoint {
                x: source.x + source.width,
                y: source_center.y,
            },
            DiagramPoint {
                x: source.x + source.width + offset,
                y: source_center.y,
            },
            DiagramPoint {
                x: source.x + source.width + offset,
                y: source.y - offset,
            },
            DiagramPoint {
                x: source_center.x,
                y: source.y - offset,
            },
            DiagramPoint {
                x: source_center.x,
                y: source.y,
            },
        ]
    } else if (target_center.x - source_center.x).abs() >= (target_center.y - source_center.y).abs()
    {
        let forward = target_center.x >= source_center.x;
        let start = DiagramPoint {
            x: if forward {
                source.x + source.width
            } else {
                source.x
            },
            y: source_center.y,
        };
        let end = DiagramPoint {
            x: if forward {
                target.x
            } else {
                target.x + target.width
            },
            y: target_center.y,
        };
        let middle = (start.x + end.x) / 2.0;
        vec![
            start,
            DiagramPoint {
                x: middle,
                y: start.y,
            },
            DiagramPoint {
                x: middle,
                y: end.y,
            },
            end,
        ]
    } else {
        let forward = target_center.y >= source_center.y;
        let start = DiagramPoint {
            x: source_center.x,
            y: if forward {
                source.y + source.height
            } else {
                source.y
            },
        };
        let end = DiagramPoint {
            x: target_center.x,
            y: if forward {
                target.y
            } else {
                target.y + target.height
            },
        };
        let middle = (start.y + end.y) / 2.0;
        vec![
            start,
            DiagramPoint {
                x: start.x,
                y: middle,
            },
            DiagramPoint {
                x: end.x,
                y: middle,
            },
            end,
        ]
    };
    let label_point = longest_segment_midpoint(&points);
    RoutedDiagramEdge {
        id: edge.id.clone(),
        source: edge.source.clone(),
        target: edge.target.clone(),
        points,
        label_point,
    }
}

fn center(node: &PositionedDiagramNode) -> DiagramPoint {
    DiagramPoint {
        x: node.x + node.width / 2.0,
        y: node.y + node.height / 2.0,
    }
}

fn longest_segment_midpoint(points: &[DiagramPoint]) -> DiagramPoint {
    points
        .windows(2)
        .max_by(|left, right| distance(left[0], left[1]).total_cmp(&distance(right[0], right[1])))
        .map(|segment| DiagramPoint {
            x: (segment[0].x + segment[1].x) / 2.0,
            y: (segment[0].y + segment[1].y) / 2.0,
        })
        .unwrap_or(DiagramPoint { x: 0.0, y: 0.0 })
}

fn distance(left: DiagramPoint, right: DiagramPoint) -> f64 {
    (left.x - right.x).abs() + (left.y - right.y).abs()
}
