# Contributing

Thanks for working on `@moritzbrantner/diagrams`. This package is a TypeScript
and React 19 diagram primitive library built with Bun.

## Local setup

```sh
bun install
bun run verify
```

Use the latest stable Bun; the repository declares no Bun version and `bun.lock` keeps dependencies frozen.

## Development workflow

Create a branch from `main`, keep changes focused, and open a pull request with
the test evidence that matches the change. Do not commit generated directories
such as `dist/`, `dist-examples/`, `docs/`, `coverage/`, or Playwright reports.

Useful commands:

- `bun run check-types`
- `bun run lint`
- `bun run format:check`
- `bun run test`
- `bun run test:coverage`
- `bun run api:check`
- `bun run build:examples`
- `bun run pack:check`
- `bun run test:e2e`
- `bun run previews` redraws the gallery previews after an example or the look of a diagram changes
- `bun run verify`

Run `bun run format` before committing formatting-only fixes.

## Code organization

Keep tests and stories colocated with the source they exercise. Unit tests should
sit next to the module or component under test as `*.test.ts` or `*.test.tsx`;
Playwright coverage should live under the app or package source area it verifies
as `*.e2e.spec.ts`, `*.visual.spec.ts`, or `*.storybook.spec.ts`; stories should
live next to the component family they document as `*.stories.tsx`.

Avoid catch-all files that grow into thousands of lines. When a file starts
mixing unrelated responsibilities, split it into smaller files or bundles based
on purpose, such as diagram family, interaction type, data model, renderer, or
shared test support. Prefer cohesive groups with clear ownership over one large
file that is difficult to scan or maintain.

## Public API changes

The package is still pre-`1.0`. Public APIs may change, but every intentional
API change must include:

- tests for changed behavior
- an API report update from `bun run api:check`
- a changeset describing the release impact
- changelog-ready migration notes for breaking changes

Runtime API redesigns should be kept out of repository-maturity or tooling-only
pull requests.

## Releases

The package is not published to npm; consumers install a commit-pinned git
dependency. Changesets records release notes and versions.

1. Add a changeset with `bun run changeset`.
2. Select the correct semver impact.
3. Merge to `main`.
4. To cut a version, run `bun run version-packages` and open a pull request with
   the resulting `package.json` and `CHANGELOG.md` changes.
