/**
 * The app's manifest binding (doc 118 §4; REQ-008).
 *
 * The AUTHORED source is `icon-consumer.yaml`; the build generates
 * `icon-consumer.json` from it (`make consumer`) and the app imports that JSON
 * — no YAML parser, no second reader. The platform validates the shape
 * (`readConsumerManifest`); a shape error is a build bug, so this module logs
 * it and keeps the fallback address rather than half-rendering the drawer.
 *
 * The widget never repeats `("ui", "solid", "search")`: it asks for the
 * `selector-search` slot and the address comes from the manifest.
 */

import manifestData from "../icon-consumer.json"
import {
  readConsumerManifest,
  type ConsumerManifest,
} from "ags-platform/ports/consumer-manifest"
import {
  FALLBACK_SEARCH,
  slotAddress,
  type SlotAddress,
} from "../lib/consumer"

let manifest: ConsumerManifest | null = null
try {
  manifest = readConsumerManifest(manifestData)
} catch (error) {
  console.error(
    `wallpaper-selector: icon-consumer.json is not a valid consumer manifest: ${error}`,
  )
}

/** The validated manifest this build ships; null only on a build bug. */
export const CONSUMER_MANIFEST = manifest

/** The magnifier's address: group/surface/variant from the manifest slot. */
export const SEARCH_SLOT: SlotAddress = slotAddress(
  manifest,
  "selector-search",
  FALLBACK_SEARCH,
)
