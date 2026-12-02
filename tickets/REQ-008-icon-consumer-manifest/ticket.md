---
id: REQ-008
title: "Adopt the authored consumer manifest (icon-consumer.yaml)"
kind: requirement
status: in-progress
lane: direct
links:
  openspec: none
  bmad: none
worktree: .worktrees/REQ-008/
branch: ticket/REQ-008-icon-consumer-manifest
---

# Adopt the authored consumer manifest (icon-consumer.yaml)

## Requirement

Program REQ-149 (doc 118 §4) replaces the tool-side `icon-consumers.yaml`
declaration with ONE authored `icon-consumer.yaml`: slots, panels, scripts,
plus a build-time `consumer-registry.json`. The app resolves its glyph from
the manifest (through the build-generated JSON) instead of hardcoding the
group/surface at the call site.

1. `icon-consumer.yaml` (version 1, `id: wallpaper-selector`) declares the
   panel `selector-window` with the slot `selector-search` (group `ui`,
   surface `solid`, variant `search`).
2. A build bridge (`scripts/gen-icon-consumer.mjs`, YAML→JSON via host
   `python3` + PyYAML) validates with the platform v1.9.0 readers and writes
   `icon-consumer.json` + `consumer-registry.json`; `make consumer-check` is
   the drift gate and part of `make ci`.
3. `ui/OverlayWindow.tsx` resolves the magnifier from the manifest slot
   instead of the literal `("ui", "solid", "search")`; the stock symbolic
   fallback stays.
4. `AGS_PLATFORM_VERSION` (and every surface that pins it) is `v1.9.0`.
5. Tests cover the manifest shape/corpus lint, the registry, and the slot
   lookup; the retired `icon-consumers.yaml` and its test are gone.

## Acceptance

- [ ] `icon-consumer.yaml`, `icon-consumer.json` and `consumer-registry.json`
      exist and pass the platform readers + corpus lint.
- [ ] The search slot lookup comes from the manifest, with the symbolic
      fallback unchanged.
- [ ] `make consumer-check`, `make test`, `make conformance`, `make drift`
      are green; `make gates` passes on the fresh worktree.
- [ ] Tagged, merged fast-forward to `main` and pushed.
