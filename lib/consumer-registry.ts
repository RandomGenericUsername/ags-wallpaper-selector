/**
 * The selector's consumer registry: the ONE code seam `icon-consumer.yaml`
 * names (doc 118 §4.3; platform v1.9.0).
 *
 * The manifest owns structure; the app owns logic. `trigger.open` is a
 * registered open flag, so it lives in the states bucket beside any state
 * functions (there are none yet: the window's one glyph is a literal
 * `variant: search`). `scripts/gen-icon-consumer.mjs` writes the keys to
 * `consumer-registry.json`, and the tests run the platform's
 * `lintConsumerNames` over the manifest + registry — a typo is a test failure,
 * not a blank glyph.
 *
 * `selectorOpen` is the overlay's open state (`OverlayState.phase !==
 * "closed"` in `lib/state.ts`); the launcher toggles the window and the app
 * holds this flag while the panel is up.
 *
 * PURE: no `gi://*`, no `ags/*`, no I/O.
 */

/** A registered state function: snapshot → icon state key. */
export type StateFn = (state: never) => string

/** A registered value function: snapshot → the element's live value. */
export type ValueFn = (state: never) => string | number | boolean

/** A registered condition: snapshot → visibility. */
export type ConditionFn = (state: never) => boolean

/** A registered action. */
export type ActionFn = () => void

/** The state-key functions the manifest's `state` fields name (none yet). */
export const STATE_FNS: Readonly<Record<string, StateFn>> = Object.freeze({})

/** The open-state flags a panel trigger/visibility reads. */
export const OPEN_FLAGS = Object.freeze(["selectorOpen"] as const)

/** The value functions the manifest's `value` fields name (none yet). */
export const VALUE_FNS: Readonly<Record<string, ValueFn>> = Object.freeze({})

/** The condition functions the manifest's `condition`/`visibleWhen` fields name. */
export const CONDITION_FNS: Readonly<Record<string, ConditionFn>> = Object.freeze({})

/** The action handlers the manifest's `action` fields name (none yet). */
export const ACTION_FNS: Readonly<Record<string, ActionFn>> = Object.freeze({})
