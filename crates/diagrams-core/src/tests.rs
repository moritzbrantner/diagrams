use crate::*;

fn fixture() -> DiagramLayoutInput {
    DiagramLayoutInput {
        nodes: [
            ("gateway", "platform"),
            ("orders", "platform"),
            ("db", "platform"),
            ("payments", "external"),
        ]
        .into_iter()
        .map(|(id, group)| DiagramLayoutNodeInput {
            id: id.to_owned(),
            width: 188.0,
            height: 104.0,
            group_id: Some(group.to_owned()),
        })
        .collect(),
        edges: [
            ("gateway-orders", "gateway", "orders"),
            ("orders-db", "orders", "db"),
            ("orders-payments", "orders", "payments"),
        ]
        .into_iter()
        .map(|(id, source, target)| DiagramLayoutEdgeInput {
            id: id.to_owned(),
            source: source.to_owned(),
            target: target.to_owned(),
        })
        .collect(),
        groups: ["platform", "external"]
            .into_iter()
            .map(|id| DiagramLayoutGroupInput { id: id.to_owned() })
            .collect(),
        options: DiagramLayoutOptions::default(),
    }
}

#[test]
fn grouped_layout_is_deterministic_and_centers_related_groups() {
    let first = layout_graph(fixture()).unwrap();
    let second = layout_graph(fixture()).unwrap();
    assert_eq!(first, second);
    let orders = first.nodes.iter().find(|node| node.id == "orders").unwrap();
    let payments = first
        .nodes
        .iter()
        .find(|node| node.id == "payments")
        .unwrap();
    assert!((orders.y - payments.y).abs() < 1.0);
}

#[test]
fn cycles_remain_bounded() {
    let mut input = fixture();
    input.edges.push(DiagramLayoutEdgeInput {
        id: "cycle".to_owned(),
        source: "payments".to_owned(),
        target: "gateway".to_owned(),
    });
    let layout = layout_graph(input).unwrap();
    assert!(layout.bounds.width.is_finite() && layout.bounds.height.is_finite());
}

#[test]
fn visibility_culls_far_nodes() {
    let layout = layout_graph(fixture()).unwrap();
    let gateway = layout
        .nodes
        .iter()
        .find(|node| node.id == "gateway")
        .unwrap();
    let visible = query_visibility(
        &layout,
        DiagramVisibilityQuery {
            viewport: gateway.bounds(),
            overscan: 0.0,
        },
    )
    .unwrap();
    assert!(visible.node_ids.contains(&"gateway".to_owned()));
    assert!(visible.node_ids.len() < layout.nodes.len());
}
