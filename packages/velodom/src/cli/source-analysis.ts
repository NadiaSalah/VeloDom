/**
 * ----------------------------------------
 * Module: CLI Source Analysis
 * ----------------------------------------
 *
 * Conservative source heuristics for project diagnostics. These are not a
 * JavaScript parser and must not be used to enforce runtime security.
 * ----------------------------------------
 */

import { escapeRegExp } from "../shared/regexp.ts";
import { normalizeModuleName } from "./analyzer.ts";

/** Finds the component references. */
export function findComponentReferences(source: string) {
  const names = new Set<string>();

  for (const match of source.matchAll(/<vd-component\b[^>]*\bname=["']([^"']+)["'][^>]*>/gi)) {
    names.add(normalizeModuleName(match[1] || ""));
  }

  for (const match of source.matchAll(/\b(?:data-)?vd-component=["']([^"']+)["']/gi)) {
    names.add(normalizeModuleName(match[1] || ""));
  }

  return [...names].filter(Boolean).sort();
}

/** Finds the request references. */
export function findRequestReferences(source: string) {
  return [...source.matchAll(/\b(?:data-)?vd-request=["']([^"'{]+)["']/gi)]
    .map(match => match[1]?.trim() || "")
    .filter(Boolean)
    .sort();
}

/** Finds the ref references. */
export function findRefReferences(source: string) {
  return [...source.matchAll(/\b(?:data-)?vd-ref=["']([^"']+)["']/gi)]
    .map(match => match[1]?.trim() || "")
    .filter(Boolean)
    .sort();
}

/** Finds the missing ref usages. */
export function findMissingRefUsages(source: string) {
  const refs = new Set<string>();

  for (const match of source.matchAll(/\$refs\.([A-Za-z_$][\w$]*)/g)) {
    const name = match[1];

    if (name) refs.add(name);
  }

  for (const match of source.matchAll(/\$refs\[['"]([^'"]+)['"]\]/g)) {
    const name = match[1]?.trim();

    if (name) refs.add(name);
  }

  return [...refs].filter(Boolean).sort();
}

/** Finds the event references. */
export function findEventReferences(source: string) {
  return findEventBindings(source).map(binding => (
    `${binding.event} -> ${binding.expression}`
  ));
}

/** Finds the event bindings. */
export function findEventBindings(source: string) {
  const events = new Map<string, {
    event: string;
    expression: string;
    handler?: string;
  }>();

  for (const match of source.matchAll(/\bvd-on:([\w:-]+)=["']([^"']+)["']/gi)) {
    const event = match[1];
    const expression = match[2]?.trim();

    if (!event || !expression) continue;

    events.set(`${event}:${expression}`, {
      event,
      expression,
      handler: findHandlerName(expression)
    });
  }

  for (const match of source.matchAll(/\bdata-vd-on-([\w:-]+)=["']([^"']+)["']/gi)) {
    const event = match[1];
    const expression = match[2]?.trim();

    if (!event || !expression) continue;

    events.set(`${event}:${expression}`, {
      event,
      expression,
      handler: findHandlerName(expression)
    });
  }

  return [...events.values()].sort((left, right) => (
    `${left.event}:${left.expression}`.localeCompare(`${right.event}:${right.expression}`)
  ));
}

/** Finds the slot references. */
export function findSlotReferences(source: string) {
  const slots = new Set<string>();

  for (const match of source.matchAll(/\b(?:data-)?vd-get-child=["']([^"']*)["']/gi)) {
    slots.add(match[1]?.trim() || "default");
  }

  return [...slots].sort();
}

/** Finds the handler name. */
function findHandlerName(expression: string) {
  return expression.match(/^([A-Za-z_$][\w$]*)\s*(?:\(|$)/)?.[1];
}

/** Finds the state assignments. */
export function findStateAssignments(source: string) {
  const names = new Set(findExportedStateKeys(source));

  for (const match of source.matchAll(/\bstate\s*\.\s*([A-Za-z_$][\w$]*)\s*=/g)) {
    const name = match[1];

    if (name) names.add(name);
  }

  return [...names].sort();
}

/** Finds the exported state keys. */
export function findExportedStateKeys(source: string) {
  const declaration = /\bexport\s+const\s+state(?:\s*:[^=]+)?\s*=\s*\{/g
    .exec(source);

  if (!declaration) return [];

  const objectStart = source.indexOf("{", declaration.index);

  return readTopLevelObjectKeys(source, objectStart);
}

/**
 * Reads top-level object keys while skipping strings, comments, and nested
 * values. The CLI stays dependency-free and does not require TypeScript merely
 * to inspect ordinary application objects such as `state` and `expose`.
 */
export function readTopLevelObjectKeys(source: string, objectStart: number) {
  const keys = new Set<string>();
  let braces = 1;
  let brackets = 0;
  let parentheses = 0;
  let segmentStart = objectStart + 1;
  let quote = "";

  for (let index = objectStart + 1; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];

    if (quote) {
      if (character === "\\") {
        index += 1;
      } else if (character === quote) {
        quote = "";
      }
      continue;
    }

    if (character === '"' || character === "'" || character === "`") {
      quote = character;
      continue;
    }

    if (character === "/" && next === "/") {
      index = source.indexOf("\n", index + 2);
      if (index === -1) break;
      continue;
    }

    if (character === "/" && next === "*") {
      const closing = source.indexOf("*/", index + 2);

      if (closing === -1) break;
      index = closing + 1;
      continue;
    }

    if (character === "{") braces += 1;
    if (character === "[") brackets += 1;
    if (character === "(") parentheses += 1;

    if (character === "}") {
      if (braces === 1) {
        addTopLevelObjectKey(keys, source.slice(segmentStart, index));
        break;
      }
      braces -= 1;
    }
    if (character === "]") brackets -= 1;
    if (character === ")") parentheses -= 1;

    if (
      character === ","
      && braces === 1
      && brackets === 0
      && parentheses === 0
    ) {
      addTopLevelObjectKey(keys, source.slice(segmentStart, index));
      segmentStart = index + 1;
    }
  }

  return [...keys].sort();
}

/** Adds the top level object key. */
function addTopLevelObjectKey(keys: Set<string>, segment: string) {
  const value = segment.replace(
    /^(?:\s|\/\/[^\r\n]*(?:\r?\n|$)|\/\*[\s\S]*?\*\/)*/,
    ""
  );

  if (!value || value.startsWith("...")) return;

  const quoted = value.match(/^(["'])([^"']+)\1\s*:/);
  const identifier = value.match(/^([A-Za-z_$][\w$]*)\s*(?=:|\(|$)/);
  const key = quoted?.[2] || identifier?.[1];

  if (key) keys.add(key);
}

/** Finds the state declaration references. */
export function findStateDeclarationReferences(source: string) {
  return [...source.matchAll(/\b(?:data-)?vd-state=["']([^"']+)["']/gi)]
    .map(match => match[1]?.trim() || "")
    .filter(Boolean)
    .sort();
}

/** Finds the expose names. */
export function findExposeNames(source: string) {
  const names = new Set<string>();
  const arraySource = source.match(/\bexpose\s*[:=]\s*\[([^\]]*)\]/)?.[1] || "";

  for (const match of arraySource.matchAll(/["']([^"']+)["']/g)) {
    const name = match[1]?.trim();

    if (name) names.add(name);
  }

  for (const match of source.matchAll(/\bexpose\s*\(\s*["']([^"']+)["']\s*\)/g)) {
    const name = match[1]?.trim();

    if (name) names.add(name);
  }

  const objectPattern = /\bexpose(?:\s*:\s*\{|(?:\s*:\s*[^=;\r\n]+)?\s*=\s*\{)/g;

  for (const match of source.matchAll(objectPattern)) {
    const objectStart = source.indexOf("{", match.index);

    readTopLevelObjectKeys(source, objectStart).forEach(name => names.add(name));
  }

  return [...names].filter(Boolean).sort();
}

/** Evaluates the `hasScriptSymbol()` condition for the supplied input. */
export function hasScriptSymbol(source: string, name: string) {
  if (!source.trim()) return false;

  const escaped = escapeRegExp(name);
  const patterns = [
    new RegExp(`\\bstate\\s*\\.\\s*${escaped}\\s*=`),
    new RegExp(`\\bfunction\\s+${escaped}\\s*\\(`),
    new RegExp(`\\bexport\\s+(?:async\\s+)?function\\s+${escaped}\\s*\\(`),
    new RegExp(`\\b(?:const|let|var)\\s+${escaped}\\b`),
    new RegExp(`\\b${escaped}\\s*:\\s*(?:async\\s*)?(?:function|\\(|[A-Za-z_$][\\w$]*\\s*=>)`)
  ];

  return patterns.some(pattern => pattern.test(source));
}
