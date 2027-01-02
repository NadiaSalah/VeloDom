/**
 * ----------------------------------------
 * Module: Scoped Folder Styles
 * ----------------------------------------
 *
 * Loads page/component CSS resources and rewrites selectors under a generated
 * scope attribute while preserving nested at-rules.
 * ----------------------------------------
 */

import { VD } from "./constants.ts";
import { reportUserActionError } from "./errors/error-reporter.ts";
import { assertRequestActive, awaitWithAbort } from "./shared/cancellation.ts";

type StyleLoader = () => string | Promise<string>;
type StyleMap = Record<string, StyleLoader>;
type StyleEntry = [string, StyleLoader];
const styleSelections = new WeakMap<StyleMap, {
  html: Record<string, StyleLoader>;
  folders: Map<string, StyleEntry[]>;
}>();

let scopeIndex = 0;

/** Registers a private validated adapter snapshot; mutable direct maps stay uncached. */
export function registerScopedStyleMap(styleModules: StyleMap, html: Record<string, StyleLoader>) {
  styleSelections.set(styleModules, { html, folders: new Map() });
  return styleModules;
}

/** Selects styles once per discovered folder, preserving nested prefixes and cascade order. */
function selectFolderStyles(styleModules: StyleMap, folderPrefix: string): StyleEntry[] {
  const selection = styleSelections.get(styleModules);
  const cache = selection && folderPrefix.endsWith("/")
    && Object.hasOwn(selection.html, folderPrefix.slice(0, -1))
    ? selection.folders : undefined;
  let entries = cache?.get(folderPrefix);

  if (!entries) {
    entries = Object.entries(styleModules)
      .filter(([filePath]) => filePath.startsWith(folderPrefix))
      .sort(([a], [b]) => a.localeCompare(b));
    cache?.set(folderPrefix, entries);
  }

  return entries;
}

/** Loads and scopes every stylesheet belonging to one resource folder. */
export async function applyScopedFolderStyles(
  root: Element,
  styleModules: StyleMap,
  folderPrefix: string,
  signal?: AbortSignal,
  releaseOnAbort = false
): Promise<void> {
  assertRequestActive(signal);
  const entries = selectFolderStyles(styleModules, folderPrefix);

  if (!entries.length) return;

  const scopeId = `vd-scope-${++scopeIndex}`;
  const scopeSelector = `[${VD.SCOPE}~="${scopeId}"]`;

  let cssChunks: string[];
  try {
    cssChunks = await awaitWithAbort(Promise.all(
      entries.map(([, load]) => load())
    ), signal);
  } catch (err) {
    if (signal?.aborted) throw err;
    reportUserActionError(err, {
      title: "Style Load Error",
      file: "velodom/styles.ts",
      line: 16,
      hint: "Check CSS file names and syntax in page/component folders."
    });

    return;
  }

  assertRequestActive(signal);
  root.setAttribute(VD.SCOPE, `${root.getAttribute(VD.SCOPE) || ""} ${scopeId}`.trim());
  const style = document.createElement("style");
  style.textContent = cssChunks
    .map((css, index) => scopeCss(
      css,
      scopeSelector,
      entries[index]?.[0] || ""
    ))
    .join("\n");

  root.prepend(style);
  if (releaseOnAbort) signal?.addEventListener("abort", () => {
    style.remove();
    const scopes = (root.getAttribute(VD.SCOPE) || "").split(" ").filter(id => id && id !== scopeId);
    if (scopes.length) root.setAttribute(VD.SCOPE, scopes.join(" "));
    else root.removeAttribute(VD.SCOPE);
  }, { once: true });
}

/** Scopes one CSS string while preserving explicit :global(...) selectors. */
export function scopeCss(
  css: string,
  scopeSelector: string,
  sourceFile = ""
): string {
  return scopeCssBlock(css, scopeSelector, sourceFile);
}

/** Scopes the CSS block to one resource. */
function scopeCssBlock(
  content: string,
  scopeSelector: string,
  sourceFile: string
): string {
  let index = 0;
  let output = "";

  while (index < content.length) {
    const open = content.indexOf("{", index);

    if (open === -1) {
      output += content.slice(index);
      break;
    }

    const selector = content.slice(index, open).trim();
    const close = findMatchingBrace(content, open);

    if (close === -1) {
      reportUserActionError("Unmatched CSS brace", {
        title: "Invalid Scoped CSS",
        file: sourceFile || "velodom/styles.ts",
        line: 47,
        hint: "Make sure every '{' has a matching '}'."
      });

      output += content.slice(index);
      break;
    }

    const body = content.slice(open + 1, close);

    if (selector.startsWith("@")) {
      if (isNestedAtRule(selector)) {
        output += `${selector} {${scopeCssBlock(body, scopeSelector, sourceFile)}}`;
      } else {
        output += `${selector} {${body}}`;
      }
    } else {
      output += `${scopeSelectorList(selector, scopeSelector)} {${body}}`;
    }

    index = close + 1;
  }

  return output;
}

/** Finds the matching brace. */
function findMatchingBrace(text: string, openIndex: number): number {
  let depth = 0;

  for (let i = openIndex; i < text.length; i += 1) {
    const char = text[i];

    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;

    if (depth === 0) return i;
  }

  return -1;
}

/** Evaluates the `isNestedAtRule()` condition for the supplied input. */
function isNestedAtRule(selector: string): boolean {
  return /@media|@supports|@container|@layer/i.test(selector);
}

/** Scopes the selector list. */
function scopeSelectorList(
  selectorList: string,
  scopeSelector: string
): string {
  return selectorList
    .split(",")
    .map(selector => scopeSingleSelector(selector.trim(), scopeSelector))
    .join(", ");
}

/** Scopes the single selector. */
function scopeSingleSelector(selector: string, scopeSelector: string): string {
  if (!selector) return scopeSelector;

  if (selector.includes(":global(")) {
    return scopeSelectorWithGlobal(selector, scopeSelector);
  }

  if (selector.includes(":scope")) {
    return selector.replaceAll(":scope", scopeSelector);
  }

  if (selector.startsWith(scopeSelector)) {
    return selector;
  }

  if (/^[>+~]/.test(selector)) {
    return `${scopeSelector}${selector}`;
  }

  return `${scopeSelector} ${selector}`;
}

/** Scopes the selector with global. */
function scopeSelectorWithGlobal(
  selector: string,
  scopeSelector: string
): string {
  const leadingGlobal = selector.match(/^:global\(([^)]*)\)(.*)$/);

  if (leadingGlobal) {
    const globalSelector = (leadingGlobal[1] || "").trim();
    const rest = replaceGlobalSelectors(leadingGlobal[2] || "").trim();

    if (!rest) return globalSelector;
    if (/^[>+~]/.test(rest)) return `${globalSelector} ${scopeSelector}${rest}`;

    return `${globalSelector} ${scopeSelector} ${rest}`;
  }

  return scopeSingleSelector(
    replaceGlobalSelectors(selector),
    scopeSelector
  );
}

/** Replaces the global selectors. */
function replaceGlobalSelectors(selector: string): string {
  return selector.replace(/:global\(([^)]*)\)/g, "$1");
}
