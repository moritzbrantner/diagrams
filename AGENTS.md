# Repository guidance

`@moritzbrantner/diagrams` is a React 19 library of structural diagrams (graphs, trees, timelines,
UML) with a small Rust core. Consumers install it as a commit-pinned git dependency. It follows the
shared conventions in `coding-agent-conventions`; the rules below are specific to this repository
and win where they differ. How to contribute and release is in `CONTRIBUTING.md`.

## Where things go

- `src/<name>.ts` is a public entry point and matches an entry in `exports` of `package.json`. For a
  diagram it only re-exports the component; the parts without React (`layout.ts`, `view-state.ts`,
  `structured-data.ts`, the type files) live there directly. Tests sit beside the entry point as
  `src/<name>.test.ts(x)`; `src/components.test.tsx` holds tests that render several diagrams.
- `src/components/<name>.tsx` is one diagram. When it outgrows one file, its parts move into
  `src/components/<name>/` by responsibility (types, layout, shapes, hooks), as in
  `dependency-graph/` and `uml-diagram/`.
- Code that several diagrams need exists once in `src/components/`:
  - `diagram-canvas-frame.tsx`: figure, caption, scroll area, SVG and empty message
  - `use-diagram-item-focus.ts`: roving keyboard focus, selection and Escape
  - `diagram-svg-interaction.tsx`: a selectable SVG item with its highlight and actions
  - `diagram-item-buttons.tsx`, `diagram-arrow-marker.tsx`, `diagram-edge-routes.ts`: buttons, arrow
    heads, and routing of all edges
  - `diagram-utils.tsx`: canvas hooks (viewport, search, highlighting, edge inspector), geometry,
    routing and tone classes
- `src/core.ts` is the server-safe surface: types, view state, structured data and the layout
  contract. Nothing it reaches may import React, the DOM or a component.
- `src/react.ts` is the interactive surface. The root entry point remains for compatibility.
- Repeated tool settings have one owner: `scripts/local-servers.ts` for the test servers,
  `scripts/package-aliases.ts` for resolving entry points to source, `examples/src/diagram-pages.ts`
  for the list of example pages.

## Layout and routing

There are two implementations, and they give different results:

- Every diagram positions its items and routes its edges in TypeScript (`getHullRoute` avoids
  obstacles). This is what consumers see by default.
- `crates/diagrams-core` computes a grouped layout with orthogonal routes, and viewport visibility.
  Only `architecture-diagram-rust.tsx` uses its layout: when the WASM runtime is installed and no
  node or boundary has coordinates. Otherwise it renders the TypeScript layout. No component uses
  the visibility query.

Do not add a third implementation. Put new layout computation that is independent of rendering into
`diagrams-core`. `crates/diagrams-wasm` only translates values. Coordinates, points and waypoints
that the author supplies always win over computed ones.

## Interaction

- `DiagramViewState` holds what is worth saving or sharing. Change it with a `DiagramViewDelta`;
  applying a delta that is already satisfied changes nothing.
- Hover, focus preview, tooltips and dragging stay in the component. Only a deliberate action, such
  as selecting, pinning or opening details, may change the view state.
- URLs and routing belong to the consuming application.
- Emphasis changes strokes, fills and rings. Do not lower the opacity of a group that contains text.
- A diagram that carries information also has a structured form, see `src/structured-data.ts`.

## Easy to break

- Markup, `data-slot` values, class names and accessible names are used by consumers and by the
  visual baselines. Compare the rendered output when you change shared code.
- Tailwind finds classes by scanning source text, so write complete class names, not names built
  from variables.
- Large graphs: build maps and search indexes once per input and reuse them. Hover, focus and
  selection must not add another pass over all nodes or edges.
- Do not depend on `charts`, `viz-engine` or another visualization package. Generic controls come
  from `@moritzbrantner/ui`.

## Checks

| Change              | Run before pushing                                                    |
| ------------------- | --------------------------------------------------------------------- |
| Anything            | `bun run format`, `bun run lint`, `bun run check-types`               |
| A component         | `bunx vitest run src/<name>`                                          |
| Exports or types    | `bun run api:check`, `bun run docs:check`                             |
| Rust                | `bun run verify:rust`; `bun run bench:rust` when an algorithm changes |
| Examples or stories | `bun run dev`, `bun run storybook`                                    |

CI runs everything, including the browser, visual and page-quality suites. A pull request needs the
`merge-ready` check and an up-to-date branch. A change that consumers can notice needs a changeset.
