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

import type { ConsumerManifest, ConsumerSlot } from "ags-platform/ports/consumer-manifest"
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
