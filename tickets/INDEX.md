# Ticket index

> Counting rule: completeness checks cover item files (`tickets/<id>-<slug>/ticket.md`) only.
> `tickets/_template/` (and any `tickets/_fixtures/`) are excluded from INDEX completeness counting.
> Entry format: link — title | `status` | execution links. Epics add `done/total children done`, done-when, and one nested line per child. Bugs add severity. Spikes add timebox state.

## Epics

(none)

## Requirements

- [REQ-001-standalone-wallpaper-selector/ticket.md](./REQ-001-standalone-wallpaper-selector/ticket.md) — Extract the wallpaper selector into the standalone ags-wallpaper-selector repo | `done` | links: worktree none, branch main
- [REQ-002-skin-consumption/ticket.md](./REQ-002-skin-consumption/ticket.md) — Consume the app-scoped skin plane in the wallpaper selector | `done` | links: worktree `.worktrees/REQ-002/`, branch `ticket/REQ-002-skin-consumption`; merged to main, tagged v0.3.0
- [REQ-003-appearance-migration/ticket.md](./REQ-003-appearance-migration/ticket.md) — Migrate the wallpaper selector to the v2 Appearance plane | `done` | links: worktree `.worktrees/REQ-003/`, branch `ticket/REQ-003-appearance-migration`; gates green, fast-forward merged to main, tagged v0.4.0
- [REQ-004-layout-default-size/ticket.md](./REQ-004-layout-default-size/ticket.md) — Restore the pre-v2 960×640 window default fallback | `done` | links: worktree `.worktrees/REQ-004/`, branch `ticket/REQ-004-layout-default-size`; gates green, fast-forward merged to main, tagged v0.4.1
- [REQ-005-overlay-redesign/ticket.md](./REQ-005-overlay-redesign/ticket.md) — Redesign the wallpaper selector as a full-monitor desktop overlay | `in-progress` | links: worktree `.worktrees/REQ-005/`, branch `ticket/REQ-005-overlay-redesign`; design + normative mock, implementation pending
- [REQ-006-generations-v3/ticket.md](./REQ-006-generations-v3/ticket.md) — Move the wallpaper selector to Generations v3 | `done` | links: worktree `.worktrees/REQ-006/`, branch `ticket/REQ-006-generations-v3`; gates green, fast-forward merged to main, tagged v0.5.0
- [REQ-007-icon-consumers/ticket.md](./REQ-007-icon-consumers/ticket.md) — Resolve the search glyph on the solid surface and declare icon usage | `done` | links: worktree `.worktrees/REQ-007/`, branch `ticket/REQ-007-icon-consumers`, tag `v0.6.30`
- [REQ-008-icon-consumer-manifest/ticket.md](./REQ-008-icon-consumer-manifest/ticket.md) — Adopt the authored consumer manifest (icon-consumer.yaml) | `done` | links: worktree `.worktrees/REQ-008/`, branch `ticket/REQ-008-icon-consumer-manifest`, tag `v0.7.0`
- [REQ-009-runtime-consumer-manifest/ticket.md](./REQ-009-runtime-consumer-manifest/ticket.md) — Load the runtime consumer manifest with a bundled fallback | `done` | links: worktree `.worktrees/REQ-009/`, branch `ticket/REQ-009-runtime-consumer-manifest`, tag `v0.7.1`; pin ags-platform `v1.9.1`, registry mismatch → bundled; gates green: node 84, model all green, conformance 16, drift passed, bundle 1,710,448 B, typecheck 0 in-tree

## Bugs

- [BUG-001-stale-producer-env](./BUG-001-stale-producer-env/ticket.md) — Wallpaper selector keeps using csg after tpr activation (stale RUNTIME__PALETTE__PRODUCER) | `done` | fixed by runtime v0.4.1 producer config; selector apply unchanged
- [BUG-002-removed-contrast-surface](./BUG-002-removed-contrast-surface/ticket.md) — Selector still calls the runtime's deleted contrast surface (cannot apply wallpapers) | `done` | severity high; fixed by c56e45b; CSS migrated to palette.v1 roles; gates green
- [BUG-003-hoverbar-apply-offset](./BUG-003-hoverbar-apply-offset/ticket.md) — L1 hover toolbar puts the Apply pill off-centre in its container | `done` | severity low; fixed by 3cf9dec; hoverbar now pads Apply symmetrically; gates green

## Ops tasks

- [OPS-001-dev-pin-parity/ticket.md](./OPS-001-dev-pin-parity/ticket.md) — Bump the local ags-platform pin to v1.0.1 | `done` | links: worktree `.worktrees/OPS-001/`, branch `ticket/OPS-001-dev-pin-parity`; gates green, contracts v0.8.0 unchanged; fast-forward merged to main, tagged v0.5.1
- [OPS-002-dev-pin-parity/ticket.md](./OPS-002-dev-pin-parity/ticket.md) — Bump the dev tuple to ags-platform v1.1.0 / contracts v0.12.0 | `done` | links: worktree `.worktrees/OPS-002/`, branch `ticket/OPS-002-dev-pin-parity`; gates green, dev-pin parity only; fast-forward merged to main, tagged v0.5.2

## Spikes

(none)

## Tasks

(none)

## Done (links only, newest last)

(none)
