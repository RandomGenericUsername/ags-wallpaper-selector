/**
 * The manifest slot lookup, PURE (doc 118 §4; platform v1.9.0).
 *
 * The app loads `icon-consumer.json` (built from the authored
 * `icon-consumer.yaml`) and resolves its glyphs by SLOT, not by repeating the
 * group/surface at every call site. Keeping the lookup pure means the test can
 * exercise the same function the widget uses without GTK, and a missing or
 * malformed slot falls back to the pre-manifest address instead of blanking
 * the drawer.
 *
 * A slot is the ONLY place an icon is bound. The manifest carries the
 * structure; the app carries the resolve call.
 */

import {
  lintConsumerNames,
  type ConsumerManifest,
  type ConsumerRegistry,
  type ConsumerSlot,
} from "ags-platform/ports/consumer-manifest"
import {
  loadRuntimeConsumerManifest as loadRuntimeConsumerManifestCore,
  type RuntimeConsumerManifest,
} from "ags-platform/ports/consumer-runtime"
import type { IconSurface } from "ags-platform/ports/icon-source"

/** The three facts an icon address needs: group, surface, literal variant. */
export interface SlotAddress {
  readonly group: string
  readonly surface: IconSurface
  readonly variant: string
}

/**
 * The pre-manifest search address, kept as the degraded path: `ui` is a
 * `solid` group in the corpus and `search` is its magnifier row.
 */
export const FALLBACK_SEARCH: SlotAddress = Object.freeze({
  group: "ui",
  surface: "solid",
  variant: "search",
})

/** A declared slot by id, or `undefined` when the manifest does not carry it. */
export function findSlot(
  manifest: ConsumerManifest | null,
  id: string,
): ConsumerSlot | undefined {
  return manifest?.slots.find((slot) => slot.id === id)
}

/**
 * The address of a slot. Group and surface come from the MANIFEST when the
 * slot exists; the literal variant comes from the slot (a state slot has none,
 * so the fallback's variant is used). A missing manifest/slot answers the
 * fallback unchanged.
 */
export function slotAddress(
  manifest: ConsumerManifest | null,
  id: string,
  fallback: SlotAddress,
): SlotAddress {
  const slot = findSlot(manifest, id)
  if (slot === undefined) return fallback
  return {
    group: slot.group,
    surface: slot.surface,
    variant: slot.variant ?? fallback.variant,
  }
}

/**
 * Choose the manifest the app binds to (REQ-155; platform v1.9.1).
 *
 * The platform loader already prefers the runtime projection and falls back
 * to the bundled JSON on a missing or invalid file. This seam adds the one
 * check the platform cannot make on its own: the runtime projection can be
 * written by the bench, so its code names must still match the build-time
 * registry (`lintConsumerNames`). A mismatch falls back to the bundled copy
 * instead of rendering a blank glyph.
 *
 * PURE: takes already-parsed data and the bundled copy. A bad runtime
 * manifest never throws here; a broken bundled manifest still throws (there
 * is no second fallback), and the caller keeps startup non-fatal.
 */
export interface SelectedConsumerManifest extends RuntimeConsumerManifest {
  /** True when the loaded manifest's code names missed the registry. */
  readonly registryMismatch?: boolean
}

export function selectConsumerManifest(
  loaded: RuntimeConsumerManifest,
  bundled: unknown,
  registry: ConsumerRegistry,
  id: string,
): SelectedConsumerManifest {
  if (lintConsumerNames(loaded.manifest, registry).length === 0) return loaded
  const fallback = loadRuntimeConsumerManifestCore(undefined, bundled, id)
  return {
    manifest: fallback.manifest,
    source: "bundled",
    issue: `consumer manifest "${id}" names code the registry does not declare; using the bundled manifest`,
    registryMismatch: true,
  }
}
