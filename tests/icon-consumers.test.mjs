// ---------------------------------------------------------------------------
// The icon-consumer declaration gate (spine AD-16/AD-21; platform v1.8.1).
//
// `icon-consumers.yaml` is this app's hand-written account of WHICH corpus
// groups it paints, on WHICH surface, and from WHICH kind of slot. The platform
// reader already cross-checks the declaration itself (kebab-case id, version 1,
// the flat `groups` list against the category union, and every category's
// RESOLVED surface against the declared `surfaces`); this gate adds the two
// facts the reader cannot know:
//
//   1. the declaration answers for THIS app (`id` == the manifest's `app`);
//   2. the source really calls through that surface on that group — a
//      declaration that drifts from the code is the failure this exists to
//      catch.
//
// Corpus existence ("does `icons.json` declare the group on that surface?") is
// a PROVISION-time check (`lintIconConsumers` reads the pinned corpus); this
// repo pins the platform, not the corpus, so it is not asserted here.
//
// A stock runner has no YAML dependency and the contract is JSON-shaped, so the
// file is read with the small, fail-closed subset reader below: the exact
// mapping/sequence shape a hand-written declaration needs, and a throw (never a
// silent empty value) on anything else.
//
// Run from the repo root:  make test
// ---------------------------------------------------------------------------

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  iconConsumerCategorySurface,
  readIconConsumerDeclaration,
} from "ags-platform/ports/icon-consumers";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function read(...parts) {
  return readFileSync(resolve(ROOT, ...parts), "utf8");
}

const DECLARATION_FILE = "icon-consumers.yaml";
const EXPECTED_ID = "wallpaper-selector";

/** Drop a `# …` comment, leaving a `#` inside a quoted scalar alone. */
function stripComment(line) {
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' || char === "'") quoted = !quoted;
    else if (char === "#" && !quoted && (index === 0 || /\s/.test(line[index - 1]))) {
      return line.slice(0, index);
    }
  }
  return line;
}

/** `key: value` / `key:`; null when the line is not a mapping entry. */
function pairOf(text, line) {
  const match = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/.exec(text);
  if (match === null) return null;
  return { key: match[1], value: (match[2] ?? "").trim(), line };
}

/** A plain scalar. Collections/blocks/anchors are refused, not guessed at. */
function scalarOf(raw, line) {
  const text = raw.trim();
  if (
    text === "" ||
    text.startsWith("[") ||
    text.startsWith("{") ||
    text.startsWith('"') ||
    text.startsWith("'") ||
    text.startsWith("|") ||
    text.startsWith(">") ||
    text.startsWith("&") ||
    text.startsWith("*")
  ) {
    throw new Error(`${DECLARATION_FILE}:${line}: unsupported YAML scalar ${JSON.stringify(text)}`);
  }
  if (/^-?\d+$/.test(text)) return Number(text);
  if (text === "true") return true;
  if (text === "false") return false;
  return text;
}

/**
 * Read the declaration's YAML subset: `key: scalar`, `key:` + a deeper block,
 * `- scalar`, and `- key: value` sequence entries with indented siblings.
 */
function parseDeclarationYaml(text) {
  const lines = [];
  text.split(/\r?\n/).forEach((raw, position) => {
    const line = stripComment(raw);
    if (line.trim() === "") return;
    if (/^[ ]*\t/.test(line)) {
      throw new Error(`${DECLARATION_FILE}:${position + 1}: tabs are not YAML indentation`);
    }
    lines.push({
      indent: line.length - line.trimStart().length,
      text: line.trim(),
      line: position + 1,
    });
  });

  let at = 0;
  const fail = (line, message) => {
    throw new Error(`${DECLARATION_FILE}:${line}: ${message}`);
  };

  function block(indent) {
    if (lines[at] === undefined || lines[at].indent !== indent) return null;
    return lines[at].text.startsWith("- ") ? sequence(indent) : mapping(indent);
  }

  function nested(indent, line, key) {
    const head = lines[at];
    const value = head !== undefined && head.indent > indent ? block(head.indent) : null;
    if (value === null) fail(line, `"${key}" has no value`);
    return value;
  }

  function sequence(indent) {
    const out = [];
    while (at < lines.length && lines[at].indent === indent && lines[at].text.startsWith("- ")) {
      const entry = lines[at];
      at += 1;
      const rest = entry.text.slice(2).trim();
      const pair = pairOf(rest, entry.line);
      if (pair === null) {
        out.push(scalarOf(rest, entry.line));
        continue;
      }
      const record = {};
      record[pair.key] =
        pair.value === "" ? nested(indent, pair.line, pair.key) : scalarOf(pair.value, pair.line);
      while (at < lines.length && lines[at].indent > indent) {
        const child = lines[at];
        if (child.text.startsWith("- ")) fail(child.line, "a sequence entry holds one mapping");
        at += 1;
        const next = pairOf(child.text, child.line);
        if (next === null) fail(child.line, `expected "key: value"`);
        record[next.key] =
          next.value === ""
            ? nested(child.indent, next.line, next.key)
            : scalarOf(next.value, next.line);
      }
      out.push(record);
    }
    return out;
  }

  function mapping(indent) {
    const out = {};
    while (at < lines.length && lines[at].indent === indent && !lines[at].text.startsWith("- ")) {
      const entry = lines[at];
      at += 1;
      const pair = pairOf(entry.text, entry.line);
      if (pair === null) fail(entry.line, `expected "key: value"`);
      out[pair.key] =
        pair.value === "" ? nested(indent, pair.line, pair.key) : scalarOf(pair.value, pair.line);
    }
    return out;
  }

  const document = lines.length === 0 ? null : block(lines[0].indent);
  if (document === null) fail(1, "the declaration is empty");
  if (at !== lines.length) fail(lines[at].line, "unexpected indentation");
  return document;
}

test("icon-consumers.yaml is this app's declaration and its surfaces are the category union", () => {
  const declaration = readIconConsumerDeclaration(
    parseDeclarationYaml(read(DECLARATION_FILE)),
    EXPECTED_ID,
  );

  const manifest = JSON.parse(read("app.manifest.json"));
  assert.equal(declaration.id, manifest.app, "the consumer id is the app id the composition installs");
  assert.equal(declaration.version, 1);

  const painted = [
    ...new Set(declaration.categories.map((category) => iconConsumerCategorySurface(category))),
  ];
  assert.deepEqual(
    painted.sort(),
    [...declaration.surfaces].sort(),
    "the declared surfaces are exactly what the categories paint",
  );
  assert.deepEqual(painted, ["solid"], "the `ui` group is painted on the solid surface");

  const groups = [...new Set(declaration.categories.flatMap((category) => [...category.groups]))];
  assert.deepEqual(groups.sort(), [...declaration.groups].sort());

  assert.deepEqual(
    declaration.categories.map((category) => ({
      label: category.label,
      context: category.context,
      surface: iconConsumerCategorySurface(category),
      groups: [...category.groups],
    })),
    [
      {
        label: "Selector window",
        context: "window",
        surface: "solid",
        groups: ["ui"],
      },
    ],
  );
});

test("the search glyph resolves through the surface-aware runtime lookup", () => {
  const window = read("ui", "OverlayWindow.tsx");

  assert.match(
    window,
    /import \{ runtimeResolveVariant \} from "ags-platform\/adapters\/icon-runtime"/,
    "the app resolves through the live runtime source, not the vendored registry",
  );
  assert.match(
    window,
    /const path = runtimeResolveVariant\("ui", "solid", "search"\)/,
    "the call names the group's real surface and the one variant it paints",
  );
  assert.doesNotMatch(window, /registryProvider\.resolve\(/, "no pre-surface two-argument resolve survives");

  // A null resolution keeps the stock symbolic magnifier.
  assert.match(window, /new_from_icon_name\("system-search-symbolic"\)/);
});
