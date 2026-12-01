---
id: REQ-007
title: "Resolve the search glyph on the solid surface and declare icon usage"
kind: requirement
status: in-progress
lane: direct
links:
  openspec: none
  bmad: none
worktree: .worktrees/REQ-007/
branch: ticket/REQ-007-icon-consumers
---

# Resolve the search glyph on the solid surface and declare icon usage

## Requirement

Platform v1.8.1 made icon resolution surface-aware: the provider signature is
`(group, surface, variant)`, and the pre-surface two-argument call this app
still made (`registryProvider.resolve("ui", "search")`) answers `null`, so the
themed `ui-search.svg` never painted.

1. `searchUiIcon` resolves through
   `runtimeResolveVariant("ui", "solid", "search")` — the corpus declares
   `ui.surface: solid`. The stock symbolic magnifier stays as the `null`
   fallback.
2. `icon-consumers.yaml` at the repo root declares this app's icon usage for the
   platform consumer contract: `id: wallpaper-selector`, `solid`, group `ui`,
   painted in the selector window.
3. A test reads the file with `readIconConsumerDeclaration` and asserts its
   shape and self-consistency (id equals the manifest's `app`, declared
   surfaces equal the category-union surfaces). Corpus existence stays a
   provision-time check.
4. `AGS_PLATFORM_VERSION` (and every other surface that pins it) is `v1.8.1`.
5. No two-argument resolve survives anywhere in the tree.

## Acceptance

- [ ] `ui/OverlayWindow.tsx`'s `searchUiIcon` calls
      `runtimeResolveVariant("ui", "solid", "search")` and keeps the symbolic
      fallback.
- [ ] `icon-consumers.yaml` declares `wallpaper-selector`, `solid` and `ui` with
      one truthful window category.
- [ ] `tests/icon-consumers.test.mjs` passes and is part of `make test`.
- [ ] The Makefile, CI workflow, app-contract and drift gates pin/expect
      `v1.8.1` and the runtime icon source.
- [ ] `make gates` passes (fresh worktree, no gate-ordering failure).
- [ ] Tagged, merged fast-forward to `main` and pushed.

## Done-when

`make gates` passes on `ticket/REQ-007-icon-consumers`, the branch is merged
fast-forward to `main`, and an annotated patch release is tagged and pushed.
