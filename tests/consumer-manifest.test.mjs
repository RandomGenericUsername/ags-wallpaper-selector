// ---------------------------------------------------------------------------
// The consumer manifest gate (doc 118 §4; platform v1.9.0; REQ-008).
//
// `icon-consumer.yaml` is the ONE authored source: the selector's
// `selector-window` panel and its `selector-search` slot. The build generates
// `icon-consumer.json` + `consumer-registry.json` from it; these tests read the
// BUILT JSON the app ships and validate it with the platform readers, so a
// hand edit of the JSON cannot pass (`make consumer-check` is the drift gate).
//
// Asserted here:
//   1. the manifest is version 1, answers for THIS app, and carries the one
//      truthful panel/slot;
//   2. every slot group exists in the pinned corpus and serves its surface
//      (`lintConsumerManifest`);
//   3. every code name is registered (`lintConsumerNames`);
//   4. the slot lookup the app uses resolves group/surface/variant, with the
//      pre-manifest fallback for a missing slot;
//   5. the source resolves through that slot and keeps the symbolic fallback;
//      the retired `icon-consumers.yaml` is gone.
//
// Run from the repo root:  make test
// ---------------------------------------------------------------------------

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  lintConsumerManifest,
  lintConsumerNames,
  readConsumerManifest,
  readConsumerRegistry,
} from "ags-platform/ports/consumer-manifest";
import { readIconGroup } from "ags-platform/ports/icon-manifest";
import { loadRuntimeConsumerManifest as loadRuntimeConsumerManifestCore } from "ags-platform/ports/consumer-runtime";
import {
  FALLBACK_SEARCH,
  selectConsumerManifest,
  slotAddress,
} from "../lib/consumer.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function read(...parts) {
  return readFileSync(resolve(ROOT, ...parts), "utf8");
}

const MANIFEST = readConsumerManifest(JSON.parse(read("icon-consumer.json")));
const REGISTRY = readConsumerRegistry(JSON.parse(read("consumer-registry.json")));

/** The pinned corpus projection the platform ships (dotfiles-assets v1.5.0). */
function corpus() {
  const path = fileURLToPath(new URL("icons.json", import.meta.resolve("ags-platform")));
  const artifact = JSON.parse(readFileSync(path, "utf8"));
  const groups = {};
  const names = new Set();
  for (const slot of MANIFEST.slots) names.add(slot.group);
  for (const panel of MANIFEST.panels) {
    for (const element of panel.elements) {
      if (typeof element.group === "string") names.add(element.group);
    }
  }
  for (const name of names) groups[name] = readIconGroup(artifact[name], name);
  return groups;
}

test("the manifest is the selector's, version 1, with the one search slot", () => {
  assert.equal(MANIFEST.version, 1);
  assert.equal(MANIFEST.id, "wallpaper-selector");
  assert.equal(MANIFEST.id, JSON.parse(read("app.manifest.json")).app);
  assert.deepEqual(
    MANIFEST.slots.map((slot) => ({
      id: slot.id,
      group: slot.group,
      surface: slot.surface,
      variant: slot.variant,
    })),
    [{ id: "selector-search", group: "ui", surface: "solid", variant: "search" }],
  );
  assert.deepEqual(
    MANIFEST.panels.map((panel) => ({
      id: panel.id,
      label: panel.label,
      trigger: panel.trigger,
      elements: panel.elements.map((element) => element.id),
    })),
    [
      {
        id: "selector-window",
        label: "Wallpaper selector",
        trigger: { slot: "selector-search", open: "selectorOpen" },
        elements: ["selector-window-search"],
      },
    ],
  );
});

test("every slot binds a real corpus group that serves its surface", () => {
  assert.deepEqual(lintConsumerManifest(MANIFEST, corpus()), []);
});

test("every code name the manifest uses is registered", () => {
  assert.deepEqual(lintConsumerNames(MANIFEST, REGISTRY), []);
  assert.deepEqual(Object.keys(REGISTRY).sort(), [
    "actions",
    "conditions",
    "states",
    "values",
  ]);
  assert.ok(REGISTRY.states.includes("selectorOpen"), "the trigger open flag");
});

test("the slot lookup resolves the manifest address, with the fallback intact", () => {
  assert.deepEqual(slotAddress(MANIFEST, "selector-search", FALLBACK_SEARCH), {
    group: "ui",
    surface: "solid",
    variant: "search",
  });
  assert.deepEqual(slotAddress(MANIFEST, "no-such-slot", FALLBACK_SEARCH), FALLBACK_SEARCH);
  assert.deepEqual(slotAddress(null, "selector-search", FALLBACK_SEARCH), FALLBACK_SEARCH);
});

test("the runtime manifest is preferred and its slot still resolves", () => {
  const runtime = {
    ...MANIFEST,
    slots: MANIFEST.slots.map((slot) => ({ ...slot, variant: "search-alt" })),
  };
  const selected = selectConsumerManifest(
    loadRuntimeConsumerManifestCore(runtime, MANIFEST, "wallpaper-selector"),
    MANIFEST,
    REGISTRY,
    "wallpaper-selector",
  );
  assert.equal(selected.source, "runtime");
  assert.deepEqual(
    slotAddress(selected.manifest, "selector-search", FALLBACK_SEARCH),
    { group: "ui", surface: "solid", variant: "search-alt" },
  );
});

test("a missing or invalid runtime manifest falls back to the bundled copy", () => {
  const missing = selectConsumerManifest(
    loadRuntimeConsumerManifestCore(undefined, MANIFEST, "wallpaper-selector"),
    MANIFEST,
    REGISTRY,
    "wallpaper-selector",
  );
  assert.equal(missing.source, "bundled");
  assert.deepEqual(
    slotAddress(missing.manifest, "selector-search", FALLBACK_SEARCH),
    { group: "ui", surface: "solid", variant: "search" },
  );

  const invalid = selectConsumerManifest(
    loadRuntimeConsumerManifestCore({ version: 99 }, MANIFEST, "wallpaper-selector"),
    MANIFEST,
    REGISTRY,
    "wallpaper-selector",
  );
  assert.equal(invalid.source, "bundled");
  assert.match(invalid.issue ?? "", /runtime manifest is invalid/);
  assert.deepEqual(
    slotAddress(invalid.manifest, "selector-search", FALLBACK_SEARCH),
    { group: "ui", surface: "solid", variant: "search" },
  );
});

test("a runtime manifest whose names miss the registry falls back to bundled", () => {
  const runtime = {
    ...MANIFEST,
    panels: MANIFEST.panels.map((panel) => ({
      ...panel,
      trigger: { ...panel.trigger, open: "notRegistered" },
    })),
  };
  const loaded = loadRuntimeConsumerManifestCore(runtime, MANIFEST, "wallpaper-selector");
  assert.equal(loaded.source, "runtime");
  assert.notDeepEqual(lintConsumerNames(loaded.manifest, REGISTRY), []);

  const selected = selectConsumerManifest(
    loaded,
    MANIFEST,
    REGISTRY,
    "wallpaper-selector",
  );
  assert.equal(selected.source, "bundled");
  assert.equal(selected.registryMismatch, true);
  assert.match(selected.issue ?? "", /registry/);
  assert.deepEqual(lintConsumerNames(selected.manifest, REGISTRY), []);
  assert.deepEqual(
    slotAddress(selected.manifest, "selector-search", FALLBACK_SEARCH),
    { group: "ui", surface: "solid", variant: "search" },
  );
});

test("the app binds the runtime loader and lints it against the registry", () => {
  const binding = read("ui", "consumer.ts");
  assert.match(binding, /from "ags-platform\/adapters\/consumer-runtime"/);
  assert.match(
    binding,
    /loadRuntimeConsumerManifest\(CONSUMER_ID, manifestData\)/,
  );
  assert.match(binding, /selectConsumerManifest\(/);
  assert.match(binding, /registryMismatch === true/);

  const selection = read("lib", "consumer.ts");
  assert.match(selection, /lintConsumerNames\(loaded\.manifest, registry\)/);
  assert.match(
    selection,
    /loadRuntimeConsumerManifest as loadRuntimeConsumerManifestCore/,
  );
});

test("the app resolves through the slot and keeps the symbolic fallback", () => {
  const window = read("ui", "OverlayWindow.tsx");
  assert.match(
    window,
    /import \{ SEARCH_SLOT \} from "\.\/consumer"/,
    "the app imports the built manifest binding",
  );
  assert.match(
    window,
    /runtimeResolveVariant\(\s*SEARCH_SLOT\.group,\s*SEARCH_SLOT\.surface,\s*SEARCH_SLOT\.variant,?\s*\)/,
    "the group/surface/variant come from the manifest slot",
  );
  assert.doesNotMatch(
    window,
    /runtimeResolveVariant\("ui", "solid", "search"\)/,
    "no hardcoded group/surface/variant survives",
  );
  assert.match(window, /new_from_icon_name\("system-search-symbolic"\)/);
});

test("the legacy declaration is retired", () => {
  assert.throws(() => read("icon-consumers.yaml"), "icon-consumers.yaml must be deleted");
});
