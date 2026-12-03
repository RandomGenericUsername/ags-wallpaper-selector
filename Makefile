.PHONY: help platform-dev contracts-dev deps types test conformance drift ci bundle typecheck gates consumer consumer-check clean

# The program tuple this app builds/tests against (AD-31/AD-34). Platform
# v1.9.0 adds the typed CONSUMER MANIFEST (doc 118 §4):
# `ports/consumer-manifest` (`readConsumerManifest`, `lintConsumerManifest`,
# `readConsumerRegistry`, `lintConsumerNames`). This app authors ONE
# `icon-consumer.yaml` (REQ-008), builds `icon-consumer.json` +
# `consumer-registry.json` from it and resolves the search glyph through the
# manifest slot. v1.9.1 adds the runtime manifest loader
# (`loadRuntimeConsumerManifest`, REQ-155): the app reads the
# provisioned/bench-written projection first and falls back to the bundled
# JSON. contracts v0.12.0 freezes the generation-bound appearance-refresh
# protocol. The tuple is LOCAL-ONLY in this run: local gates symlink it from
# .dev/ (gitignored), CI checks out the tags explicitly once published.
AGS_PLATFORM_VERSION := v1.9.1
CONTRACTS_VERSION := v0.12.0
AGS_PLATFORM_REPO := https://github.com/RandomGenericUsername/ags-platform.git
CONTRACTS_REPO := https://github.com/RandomGenericUsername/contracts.git
AGS_PLATFORM_DEV ?=
PLATFORM_FETCH_DIR := $(CURDIR)/.dev/ags-platform/$(AGS_PLATFORM_VERSION)
PLATFORM_SRC := $(if $(AGS_PLATFORM_DEV),$(AGS_PLATFORM_DEV),$(PLATFORM_FETCH_DIR))
CONTRACTS_FETCH_DIR := $(CURDIR)/.dev/contracts/$(CONTRACTS_VERSION)
CONTRACTS_ROOT ?= $(CONTRACTS_FETCH_DIR)
BUNDLE_FILE := build/ags-wallpaper-selector.js

help:
	@echo "make test         pure unit + model + settings/placement/state + commit/control-bar/layout tests (Node only)"
	@echo "make conformance  manifest + handler + template conformance"
	@echo "make drift        shared event client <-> contracts drift gate"
	@echo "make typecheck    desktop-stack tsc gate (LOCAL; needs ags + GIR)"
	@echo "make bundle       ags bundle smoke build (LOCAL; needs ags)"
	@echo "make ci           stock-runner gate: test + conformance + drift + consumer-check"
	@echo "make gates        all local gates: test + conformance + drift + consumer-check + bundle + typecheck"
	@echo "make consumer     regenerate icon-consumer.json + consumer-registry.json from the YAML"
	@echo "make consumer-check  fail when the generated consumer artifacts are stale"
	@echo ""
	@echo "Local-only tuple: put a checkout/symlink at"
	@echo "  .dev/ags-platform/v1.9.1  (or AGS_PLATFORM_DEV=/path/to/ags-platform)"
	@echo "  .dev/contracts/v0.12.0    (or CONTRACTS_ROOT=/path/to/contracts)"

# The platform shortcut. It MUST point outside node_modules: Node refuses to
# type-strip `.ts` under a real node_modules directory, but realpaths a symlink
# whose target sits outside. AGS's esbuild resolves the same bare specifier.
platform-dev:
	@mkdir -p "$(dir $(PLATFORM_FETCH_DIR))" node_modules
	@src=""; \
	if [ -n "$(AGS_PLATFORM_DEV)" ]; then \
		src="$(AGS_PLATFORM_DEV)"; \
	elif [ -f "$(PLATFORM_FETCH_DIR)/index.ts" ]; then \
		src="$(PLATFORM_FETCH_DIR)"; \
	elif [ -f "$(CURDIR)/../ags-platform/index.ts" ]; then \
		echo "==> platform-dev: linking local ags-platform checkout at $(PLATFORM_FETCH_DIR)"; \
		ln -sfn ../../../ags-platform "$(PLATFORM_FETCH_DIR)"; \
		src="$(PLATFORM_FETCH_DIR)"; \
	else \
		echo "==> platform-dev: fetching ags-platform $(AGS_PLATFORM_VERSION) (shallow)"; \
		rm -rf "$(PLATFORM_FETCH_DIR)"; \
		git clone --depth 1 --branch $(AGS_PLATFORM_VERSION) $(AGS_PLATFORM_REPO) "$(PLATFORM_FETCH_DIR)" || exit 1; \
		rm -rf "$(PLATFORM_FETCH_DIR)/.git"; \
		src="$(PLATFORM_FETCH_DIR)"; \
	fi; \
	[ -f "$$src/index.ts" ] || { echo "FAIL: platform-dev: $$src/index.ts is missing" >&2; exit 1; }; \
	ln -sfn "$$src" node_modules/ags-platform; \
	echo "==> platform-dev: node_modules/ags-platform -> $$src"

# The contracts shortcut: the same local-only tuple, symlinked from the sibling
# `contracts` checkout when present (CI sets CONTRACTS_ROOT explicitly and this
# target then does nothing).
contracts-dev:
	@mkdir -p "$(dir $(CONTRACTS_FETCH_DIR))"
	@if [ "$(CONTRACTS_ROOT)" != "$(CONTRACTS_FETCH_DIR)" ]; then \
		echo "==> contracts-dev: using CONTRACTS_ROOT=$(CONTRACTS_ROOT)"; \
	elif [ -f "$(CONTRACTS_FETCH_DIR)/event-contract.json" ]; then \
		echo "==> contracts-dev: $(CONTRACTS_FETCH_DIR) already present"; \
	elif [ -f "$(CURDIR)/../contracts/event-contract.json" ]; then \
		echo "==> contracts-dev: linking local contracts checkout at $(CONTRACTS_FETCH_DIR)"; \
		ln -sfn ../../../contracts "$(CONTRACTS_FETCH_DIR)"; \
	else \
		echo "==> contracts-dev: fetching contracts $(CONTRACTS_VERSION) (shallow)"; \
		rm -rf "$(CONTRACTS_FETCH_DIR)"; \
		git clone --depth 1 --branch $(CONTRACTS_VERSION) $(CONTRACTS_REPO) "$(CONTRACTS_FETCH_DIR)" || exit 1; \
		rm -rf "$(CONTRACTS_FETCH_DIR)/.git"; \
	fi; \
	[ -f "$(CONTRACTS_ROOT)/event-contract.json" ] || { \
		echo "FAIL: contracts-dev: $(CONTRACTS_ROOT)/event-contract.json is missing" >&2; exit 1; }

# TypeScript for the local typecheck and stock test-typecheck. Installed
# --no-save so no lockfile or node_modules is committed.
deps:
	@if [ ! -x node_modules/.bin/tsc ]; then \
		echo "==> deps: installing typescript@5.9 (npm install --no-save, gitignored)"; \
		npm install --no-save --no-package-lock typescript@5.9 >/dev/null || exit 1; \
	fi

# Machine-specific GIR declarations, generated for THIS host. `ags types`
# writes @girs/, env.d.ts and its own tsconfig.json (all gitignored); the
# committed typecheck config is tsconfig.app.json precisely to survive that.
types:
	@command -v ags >/dev/null || { echo "FAIL: types: ags is not on PATH (desktop stack)" >&2; exit 1; }
	@if [ -d "@girs" ]; then \
		echo "==> types: @girs/ already generated, skipping (rm -rf @girs to force)"; \
	else \
		echo "==> types: generating this host's GIR declarations"; \
		ags types -d "$(CURDIR)" -u || exit 1; \
	fi

# Pure unit/model tests. Node's native type stripping runs the app's real .ts
# modules; nothing reachable imports `gi://*` or `ags/*`.
test: platform-dev
	@command -v node >/dev/null || { echo "FAIL: test: node is not on PATH" >&2; exit 1; }
	@echo "==> test: node --test tests/unit.test.mjs tests/commit-flow.test.mjs tests/no-contrast-surface.test.mjs tests/control-bar-layout.test.mjs tests/appearance-consumption.test.mjs tests/settings.test.mjs tests/placement.test.mjs tests/state.test.mjs tests/palette-hint.test.mjs tests/consumer-manifest.test.mjs"
	node --test tests/unit.test.mjs tests/commit-flow.test.mjs tests/no-contrast-surface.test.mjs tests/control-bar-layout.test.mjs tests/appearance-consumption.test.mjs tests/settings.test.mjs tests/placement.test.mjs tests/state.test.mjs tests/palette-hint.test.mjs tests/consumer-manifest.test.mjs
	@echo "==> test: node tests/model.test.mjs"
	node tests/model.test.mjs

# Manifest/handler/template conformance. The platform's own checkAppRepo gate
# plus the app-specific identity, refresh and drawer-preservation assertions.
conformance: platform-dev contracts-dev
	@command -v node >/dev/null || { echo "FAIL: conformance: node is not on PATH" >&2; exit 1; }
	@[ -f "$(CONTRACTS_ROOT)/schemas/ags-app-manifest.schema.json" ] || { \
		echo "FAIL: conformance: no contracts schema at $(CONTRACTS_ROOT) (set CONTRACTS_ROOT)" >&2; exit 1; }
	@echo "==> conformance: node --test tests/app-contract.test.mjs"
	CONTRACTS_ROOT="$(CONTRACTS_ROOT)" node --test tests/app-contract.test.mjs

# Contract drift: the shared event client and the selector's structural
# consumption against the canonical contracts v0.12.0 checkout. Stock runner.
drift: platform-dev contracts-dev
	@command -v node >/dev/null || { echo "FAIL: drift: node is not on PATH" >&2; exit 1; }
	@[ -f "$(CONTRACTS_ROOT)/event-contract.json" ] || { \
		echo "FAIL: drift: no event-contract.json at $(CONTRACTS_ROOT) (set CONTRACTS_ROOT)" >&2; exit 1; }
	@echo "==> drift: node tests/event-contract-drift.mjs"
	CONTRACTS_REPO="$(CONTRACTS_ROOT)" node tests/event-contract-drift.mjs

# Stock-runner gate: exactly what CI runs. No AGS, no GTK, no generated GIR.
ci: test conformance drift consumer-check

# The two generated consumer artifacts, from the AUTHORED manifest (REQ-008).
# The generator converts icon-consumer.yaml to JSON with the host python3 +
# PyYAML (no npm YAML dependency in the app), derives the code registry from
# `lib/consumer-registry.ts`, validates both with the platform readers and
# lints the corpus. `--check` is the drift gate a hand edit cannot pass.
consumer: platform-dev
	@command -v node >/dev/null || { echo "FAIL: consumer: node is not on PATH" >&2; exit 1; }
	@command -v python3 >/dev/null || { echo "FAIL: consumer: python3 is not on PATH" >&2; exit 1; }
	@python3 -c 'import yaml' 2>/dev/null || { echo "FAIL: consumer: python3 PyYAML is missing" >&2; exit 1; }
	@echo "==> consumer: node scripts/gen-icon-consumer.mjs"
	node scripts/gen-icon-consumer.mjs

consumer-check: platform-dev
	@command -v node >/dev/null || { echo "FAIL: consumer-check: node is not on PATH" >&2; exit 1; }
	@command -v python3 >/dev/null || { echo "FAIL: consumer-check: python3 is not on PATH" >&2; exit 1; }
	@python3 -c 'import yaml' 2>/dev/null || { echo "FAIL: consumer-check: python3 PyYAML is missing" >&2; exit 1; }
	@echo "==> consumer-check: node scripts/gen-icon-consumer.mjs --check"
	node scripts/gen-icon-consumer.mjs --check

# AGS bundle smoke build. This catches an esbuild resolution/import error that
# the pure tests cannot see; it is a LOCAL gate because it needs the ags CLI.
bundle: platform-dev
	@command -v ags >/dev/null || { echo "FAIL: bundle: ags is not on PATH" >&2; exit 1; }
	@mkdir -p build
	@echo "==> bundle: ags bundle app.tsx $(BUNDLE_FILE)"
	ags bundle app.tsx "$(BUNDLE_FILE)"
	@[ -s "$(BUNDLE_FILE)" ] || { echo "FAIL: bundle: $(BUNDLE_FILE) is empty/missing" >&2; exit 1; }
	@echo "    OK: $(BUNDLE_FILE) ($$(wc -c < "$(BUNDLE_FILE)") bytes)"

# Desktop-stack typecheck: zero errors allowed in this repo's tree. Tolerate
# and count the AGS runtime's own /usr/share/ags/js errors (machine/GIR
# dependent) and the external platform unit's (AD-17: its own repo gates it).
typecheck: deps types platform-dev
	# `deps` may run AFTER the shared platform-dev node when `make gates` visits
	# test/conformance first; npm prunes the extraneous symlink. Re-link it here
	# so a fresh worktree's gate is not order-dependent.
	@[ -f node_modules/ags-platform/index.ts ] || $(MAKE) --no-print-directory platform-dev
	@[ -d "@girs" ] || { echo "FAIL: typecheck: @girs missing after types" >&2; exit 1; }
	@[ -x node_modules/.bin/tsc ] || { echo "FAIL: typecheck: typescript missing after deps" >&2; exit 1; }
	@[ -f node_modules/ags-platform/index.ts ] || { echo "FAIL: typecheck: platform link missing" >&2; exit 1; }
	@[ -e node_modules/ags ] || ln -sfn /usr/share/ags/js node_modules/ags
	@[ -e node_modules/gnim ] || ln -sfn /usr/share/ags/js/node_modules/gnim node_modules/gnim
	@echo "==> typecheck: tsc --noEmit -p tsconfig.app.json"
	@log=$$(mktemp); \
	npx tsc --noEmit -p tsconfig.app.json > "$$log" 2>&1; \
	ours=$$(grep 'error TS' "$$log" | grep -E '^(app\.tsx|lib/|ui/|env\.d\.ts)' || true); \
	thirdparty=$$(grep 'error TS' "$$log" | grep -F '/usr/share/ags/js/' || true); \
	platform=$$(grep 'error TS' "$$log" | grep -F 'ags-platform/' || true); \
	other=$$(grep 'error TS' "$$log" | grep -vE '^(app\.tsx|lib/|ui/|env\.d\.ts)' | grep -vF '/usr/share/ags/js/' | grep -vF 'ags-platform/' || true); \
	echo "    tolerated third-party errors (/usr/share/ags/js): $$(printf '%s\n' "$$thirdparty" | grep -c . || true)"; \
	echo "    tolerated ags-platform errors (external unit): $$(printf '%s\n' "$$platform" | grep -c . || true)"; \
	if [ -n "$$other" ]; then \
		echo "FAIL: errors in neither this repo nor the known ags runtime:"; \
		printf '%s\n' "$$other"; rm -f "$$log"; exit 1; \
	fi; \
	if [ -n "$$ours" ]; then \
		echo "FAIL: type errors in the ags-wallpaper-selector tree:"; \
		printf '%s\n' "$$ours"; rm -f "$$log"; exit 1; \
	fi; \
	echo "    OK: 0 errors in the ags-wallpaper-selector tree"; \
	rm -f "$$log"

gates: test conformance drift consumer-check bundle typecheck

clean:
	@rm -rf build
