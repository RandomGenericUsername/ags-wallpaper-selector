---
id: REQ-007
title: "Resolve the search glyph on the solid surface and declare icon usage"
kind: requirement
status: done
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

## Evidence

- `ui/OverlayWindow.tsx:25` imports `runtimeResolveVariant` from
  `ags-platform/adapters/icon-runtime`; `:104` is the only resolve,
  `runtimeResolveVariant("ui", "solid", "search")`. No `registryProvider` import
  or call remains in `ui/`, `lib/` or `app.tsx`.
- `ui/OverlayWindow.tsx:123` keeps the fallback,
  `Gtk.Image.new_from_icon_name("system-search-symbolic")`, which is also the
  name the pre-surface registry answered for `ui/search`, so the rendered
  result on a blank is unchanged.
- `icon-consumers.yaml:13-24` is the declaration (`version: 1`,
  `id: wallpaper-selector`, `surfaces: [solid]`, `groups: [ui]`, one category
  `Selector window`, `context: window`, explicit `surface: solid`).
- `tests/icon-consumers.test.mjs` reads that file through
  `readIconConsumerDeclaration(…, "wallpaper-selector")`, asserts
  `id === app.manifest.json.app`, that the declared surfaces equal the
  category-union surfaces (`solid`), and that the source calls
  `runtimeResolveVariant("ui", "solid", "search")` with no
  `registryProvider.resolve(`.
- `Makefile:9` `AGS_PLATFORM_VERSION := v1.8.1`; `Makefile:103-104` runs the new
  test; `.github/workflows/ci.yml:38-39,50` checks out and asserts `v1.8.1`;
  `tests/app-contract.test.mjs:281` asserts `v1.8.1`.
- `Makefile:146` re-links the platform shortcut after `deps`; without it a fresh
  worktree's first `make gates` failed at `typecheck` (`platform link missing`)
  because `npm install --no-save` prunes the extraneous symlink.
- The two source gates that named the retired import were retargeted, not
  weakened: `tests/app-contract.test.mjs:366` now requires
  `adapters/icon-runtime` plus the exact surface call, and
  `tests/event-contract-drift.mjs:257-266` replaces the "imports the platform
  IconProvider" check with "imports the platform runtime icon source" + "resolves
  the search glyph on the solid ui surface".
- `make gates` with `CONTRACTS_ROOT=/home/inumaki/Development/dotfiles/contracts`
  → exit 0:
  - `make test` — 76/76 pass in the `node --test` batch (new `icon-consumers`
    suite: 2/2) plus `tests/model.test.mjs`;
  - `make conformance` — 16/16 pass;
  - `make drift` — `all checks passed`;
  - `make bundle` — `build/ags-wallpaper-selector.js` 1553756 bytes;
  - `make typecheck` — 0 errors in the `ags-wallpaper-selector` tree, 28
    tolerated `/usr/share/ags/js` errors, 0 platform errors.
- Platform checkout: the pinned `v1.8.1` tag content
  (`69b4c6e175d2b89a51665200efec868b7bc7851e`). The corpus group `ui` serves
  `solid` and carries `search` among its variants.

Verify:

```sh
cd .worktrees/REQ-007
rg -n 'registryProvider|runtimeResolveVariant' ui/OverlayWindow.tsx
make gates CONTRACTS_ROOT=/home/inumaki/Development/dotfiles/contracts
```

## Commits

| Commit | Subject |
| --- | --- |
| `e625f80` | `docs(REQ-007): file the icon-consumer surface migration ticket` |
| `868f35a` | `fix(REQ-007): resolve the search glyph on solid and declare icon usage` |
| this closeout commit | `docs(REQ-007): record the icon-consumer migration evidence` |

## Deviations / notes

- The dead `source.kind === "name"` branch is gone: the platform
  `registryProvider` only ever answers `{kind: "file"}` or `null` (see
  `ags-platform/adapters/icon.ts:51-57`), so the branch never ran, and the final
  `system-search-symbolic` fallback already covers that name.
- The selector paints one declared group (`ui`). The corpus also carries a
  `wallpaper-selector` group, but it is the status-bar glyph owned by the bar,
  not something this window paints — it is deliberately NOT declared here.
- `make typecheck` gained the same post-`deps` platform re-link the sibling
  `ags-notifications` Makefile already carries. It is a gate-ordering fix, not a
  weakened gate: the `platform link missing` assertion still runs after it.
- Corpus existence (`lintIconConsumers` against `icons.json`) is a provision-time
  check, not this repo's; the gate asserts the declaration is self-consistent.


## Status

Complete on `ticket/REQ-007-icon-consumers`; worktree `.worktrees/REQ-007/`,
base `d2162fb` (main, `v0.6.29`). Tagged annotated patch release `v0.6.30`,
merged fast-forward to `main`; `main` and the tag are pushed. Only this
repository was modified.
