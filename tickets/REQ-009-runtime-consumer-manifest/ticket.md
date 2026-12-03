---
id: REQ-009
title: "Load the runtime consumer manifest with a bundled fallback"
kind: requirement
status: done
lane: direct
links:
  openspec: none
  bmad: none
worktree: .worktrees/REQ-009/
branch: ticket/REQ-009-runtime-consumer-manifest
---

# Load the runtime consumer manifest with a bundled fallback

## Requirement

Platform v1.9.1 adds the shared runtime consumer-manifest loader (REQ-155):
`loadRuntimeConsumerManifest(id, bundled)` reads
`$XDG_DATA_HOME/dotfiles/icon-consumers/<id>.json`, validates it and returns
`{ manifest, source: "runtime" | "bundled", issue? }`, falling back to the
bundled copy. Provisioning writes the projection; the bench can write it to
apply an edit live; the app applies it on restart (on-demand apps on next
launch).

1. `ui/consumer.ts` replaces the bundled-only load with
   `loadRuntimeConsumerManifest("wallpaper-selector", manifestData)`; the
   returned manifest is used everywhere (`CONSUMER_MANIFEST`, `SEARCH_SLOT`).
   The bundled JSON stays the fallback.
2. `lib/consumer.ts` adds the pure `selectConsumerManifest`, which lints the
   loaded manifest's code names against `consumer-registry.json`
   (`lintConsumerNames`) and returns the bundled manifest on a mismatch.
   Startup stays non-fatal.
3. A present-but-unusable runtime file logs its `issue` once; a missing file is
   normal and silent.
4. `AGS_PLATFORM_VERSION` (and every surface that pins it) is `v1.9.1`.
5. Tests cover runtime preferred, missing → bundled, invalid → bundled,
   registry mismatch → bundled, and slot resolution through the selected
   manifest.

## Acceptance

- [x] The runtime projection is read first and its manifest is bound; a
      missing/invalid file falls back to the bundled JSON.
- [x] A runtime manifest whose names miss the registry falls back to bundled;
      startup stays non-fatal.
- [x] The `selector-search` slot still resolves through the selected manifest,
      with the symbolic fallback unchanged.
- [x] `make test`, `make conformance`, `make drift` and `make consumer-check`
      are green; `make gates` passes on the fresh worktree.
- [x] Tagged `v0.7.1`, merged fast-forward to `main` and pushed.

## Files changed

- `ui/consumer.ts` — runtime-first load through
  `loadRuntimeConsumerManifest`; manifest from the loader; one issue log;
  bundled fallback.
- `lib/consumer.ts` — pure `selectConsumerManifest` (registry lint + bundled
  fallback); slot lookup unchanged.
- `tests/consumer-manifest.test.mjs` — runtime preferred, missing, invalid,
  registry mismatch, slot resolution through the selected manifest, source
  binding.
- `Makefile` / `.github/workflows/ci.yml` / `tests/app-contract.test.mjs` /
  `README.md` / `AGENTS.md` / `CHANGELOG.md` — pin `v1.9.1`, runtime manifest
  docs.
- `tickets/INDEX.md` + this ticket.

## Evidence

- `make gates` exits 0 on the fresh worktree (`/tmp/opencode/req009-gates.log`):
  node suite 84 pass (up from 80; the four new runtime-manifest tests are in
  `tests/consumer-manifest.test.mjs`), `model: all green`, conformance 16 pass,
  drift all checks passed, `consumer-check` current (1 slot / 1 panel /
  1 state), bundle 1,710,448 B, typecheck 0 errors in tree (28 tolerated
  `/usr/share/ags/js` errors, 0 platform errors).
- `make platform-dev` links `.dev/ags-platform/v1.9.1` (local checkout) into
  `node_modules/ags-platform`; the pin is asserted by
  `tests/app-contract.test.mjs` (`v1.9.1` / `v0.12.0`).
- New tests execute the real pure modules: runtime preferred, missing →
  bundled, invalid → bundled, registry mismatch → bundled, and the
  `selector-search` slot resolution through the selected manifest.

## Commits

| Commit | Subject |
| --- | --- |
| `6ee73e2` | `docs(REQ-009): file the runtime consumer-manifest ticket` |
| `36a8b40` | `feat(REQ-009): load the runtime consumer manifest with a bundled fallback` |
| this closeout commit | `docs(REQ-009): record the runtime consumer-manifest evidence` |

## Deviations / notes

- The bundled-only load lives in `ui/consumer.ts` (the GLib-facing binding),
  not in `lib/consumer.ts`; the pure registry selection seam was added to
  `lib/consumer.ts` so the stock Node suite can exercise it without GLib.
- The platform adapter (`loadRuntimeConsumerManifest`) already warns once when
  a present runtime file is unusable; the app logs only its own registry
  mismatch (`registryMismatch`) once, so each cause is logged exactly once.
- No composition pin edit here: the `apps.yaml` wallpaper-selector pin is
  reported, not edited.

## Status

Complete on `ticket/REQ-009-runtime-consumer-manifest`; worktree
`.worktrees/REQ-009/`, base `8cb41f4` (main, `v0.7.0`). Tagged annotated patch
release `v0.7.1`, merged fast-forward to `main`; `main` and the tag are pushed.
Only this repository was modified.
