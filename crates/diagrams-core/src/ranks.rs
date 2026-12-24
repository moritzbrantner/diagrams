//! Longest-path ranks. Nodes on or behind a cycle share one rank after all others.

use std::collections::{BTreeMap, BTreeSet};

pub(crate) fn ranks(
    ids: &BTreeSet<String>,
    edges: impl IntoIterator<Item = (String, String)>,
) -> BTreeMap<String, usize> {
    let mut outgoing = ids
        .iter()
        .map(|id| (id.clone(), BTreeSet::new()))
        .collect::<BTreeMap<_, BTreeSet<String>>>();
    let mut indegree = ids
        .iter()
        .map(|id| (id.clone(), 0_usize))
        .collect::<BTreeMap<_, _>>();
    for (source, target) in edges {
        if source != target && outgoing.entry(source).or_default().insert(target.clone()) {
            *indegree.entry(target).or_default() += 1;
        }
    }
    let mut ready = indegree
        .iter()
        .filter_map(|(id, degree)| (*degree == 0).then_some(id.clone()))
        .collect::<BTreeSet<_>>();
    let mut result = ids
        .iter()
        .map(|id| (id.clone(), 0))
        .collect::<BTreeMap<_, _>>();
    let mut visited = BTreeSet::new();
    while let Some(id) = ready.pop_first() {
        visited.insert(id.clone());
        let rank = result[&id];
        for target in outgoing.get(&id).into_iter().flatten() {
            result
                .entry(target.clone())
                .and_modify(|value| *value = (*value).max(rank + 1));
            let degree = indegree.get_mut(target).expect("target indegree");
            *degree -= 1;
            if *degree == 0 {
                ready.insert(target.clone());
            }
        }
    }
    let cycle_rank = result.values().copied().max().unwrap_or(0) + 1;
    for id in ids.difference(&visited) {
        result.insert(id.clone(), cycle_rank);
    }
    result
}
