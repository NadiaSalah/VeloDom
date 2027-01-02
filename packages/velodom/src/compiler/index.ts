/**
 * ----------------------------------------
 * Module: Template Compiler
 * ----------------------------------------
 *
 * Parses HTML start tags, normalizes VeloDom directives, validates template
 * expressions, emits diagnostics, and invokes optimizer extensions.
 * ----------------------------------------
 */

import { DecodingMode, EntityDecoder, htmlDecodeTree } from "entities/decode";
import {
  BINDING_DIRECTIVES,
  isPreferredDirective
} from "../shared/directives.ts";
import { VD, VD_ACCESSIBILITY, VD_EVENT_KEY_MODIFIERS, VD_SECURITY } from "../constants.ts";
import {
  ExpressionSyntaxError,
  parseExpression
} from "../expression/parser.ts";
import { getThrownString } from "../shared/thrown.ts";
import { isNamedRequestRoute } from "../shared/path.ts";
import { runTemplateOptimizers } from "./optimizer.ts";
import { getSourceLocation } from "./source-location.ts";
import type {
  CompilerDiagnostic,
  CompilerOptions,
  DirectiveMetadata,
  TemplateCompileResult,
  TemplateAst
} from "./types.ts";

interface ParsedAttribute {
  name: string;
  value: string;
  start: number;
  nameStart: number;
  nameEnd: number;
  valueStart: number;
}

interface ParsedStartTag {
  tagName: string;
  attributes: ParsedAttribute[];
  offset: number;
  selfClosing: boolean;
}

interface ElementAttributeAst extends Record<string, unknown> {
  type: "Attribute";
  name: string;
  value: string;
  offset: number;
}

interface ElementStartAst extends Record<string, unknown> {
  type: "ElementStart";
  tagName: string;
  selfClosing: boolean;
  offset: number;
  attributes: ElementAttributeAst[];
  preserveText: boolean;
}

interface AccessibilityContext {
  labelTargets: Set<string>;
  lastHeadingLevel: number;
}

interface DirectiveCompileSuccess {
  type: "legacy" | "event" | "binding" | "directive";
  name: string;
  argument?: string;
  modifiers: string[];
}

interface DirectiveCompileFailure {
  code: string;
  error: string;
}

type CompiledDirectiveName =
  | DirectiveCompileSuccess
  | DirectiveCompileFailure
  | null;

interface AttributeReplacement {
  start: number;
  end: number;
  value: string;
}

interface CompiledStartTag {
  html: string;
  diagnostics: CompilerDiagnostic[];
  metadata: DirectiveMetadata[];
  ast: ElementStartAst;
}

interface InterpolationScanBudget {
  lastClose: number;
  remaining: number;
  reportedLimit: boolean;
}

interface CompiledTextSegment {
  end: number;
  html: string;
  diagnostics: CompilerDiagnostic[];
  metadata: DirectiveMetadata[];
}

type AttributeLookup = Map<string, ParsedAttribute>;

/** Public optimizer utilities exposed through the compiler package entry. */
export {
  createRuntimeFeatureManifest,
  defineTemplateOptimizer,
  runTemplateOptimizers
} from "./optimizer.ts";

/** Public compiler contracts exposed to build-tool integrations. */
export type {
  CompilerDiagnostic,
  CompilerMode,
  CompilerOptions,
  DirectiveMetadata,
  RuntimeFeatureManifest,
  SourceLocation,
  TemplateAst,
  TemplateCompileResult,
  TemplateOptimizer,
  TemplateOptimizerContext,
  TemplateOptimizerResult
} from "./types.ts";

/** Optional compiler-backed language-service helpers for editor integrations. */
export {
  analyzeVeloDomDocument,
  getVeloDomDirectiveCompletions
} from "../language-service.ts";

/** Public editor-integration contracts. */
export type {
  VeloDomDirectiveCompletion,
  VeloDomLanguageAnalysis,
  VeloDomLanguageDocument
} from "../language-service.ts";

const RAW_TEXT_TAGS = new Set(["script", "style", "xmp", "iframe", "noembed", "noframes"]);
const RCDATA_TAGS = new Set(["textarea", "title"]);
const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const EVENT_MODIFIERS = new Set(["prevent", "stop", "once", ...VD_EVENT_KEY_MODIFIERS]);

const EXPRESSION_DIRECTIVES = new Set([
  "data-vd-alt",
  "data-vd-attr",
  "data-vd-checked",
  "data-vd-class",
  "data-vd-debounce",
  "data-vd-disabled",
  "data-vd-elseif",
  "data-vd-href",
  "data-vd-if",
  "data-vd-params",
  "data-vd-props",
  "data-vd-request-config",
  "data-vd-show",
  "data-vd-src",
  "data-vd-style",
  "data-vd-text",
  "data-vd-throttle",
  "data-vd-value"
]);

/**
 * Compiles one HTML template into normalized runtime HTML and metadata.
 */
export function compileTemplate(
  source: string,
  options: CompilerOptions = {}
): TemplateCompileResult {
  if (typeof source !== "string") {
    throw new TypeError("VeloDom compiler expected template source to be a string");
  }

  const filename = options.filename || "template.html";
  const mode = options.mode || "development";
  const diagnostics: CompilerDiagnostic[] = [];
  const metadata: DirectiveMetadata[] = [];
  const ast: TemplateAst = {
    type: "Template",
    filename,
    children: []
  };
  const accessibilityContext = createAccessibilityContext(source);
  diagnostics.push(...createSecurityDiagnostics(source, filename));
  let output = "";
  let cursor = 0;
  // HTML tag names are ASCII case-insensitive. Unicode lowercasing can change source length.
  const lowerSource = source.replace(/[A-Z]/g, letter => letter.toLowerCase());
  // Valid expressions consume adjacent, disjoint source ranges. Bound rescans
  // of malformed openers/quotes without limiting the length of a valid one.
  const interpolationBudget: InterpolationScanBudget = {
    lastClose: source.lastIndexOf("}}"),
    remaining: source.length * 4,
    reportedLimit: false
  };

  while (cursor < source.length) {
    const compiledText = compileTextSegment(source, cursor, filename, interpolationBudget);
    output += compiledText.html;
    diagnostics.push(...compiledText.diagnostics);
    metadata.push(...compiledText.metadata);

    const open = compiledText.end;
    if (open === source.length) break;

    if (source.startsWith("<!--", open)) {
      const commentEnd = source.indexOf("-->", open + 4);
      const end = commentEnd === -1
        ? source.length
        : commentEnd + 3;

      output += source.slice(open, end);
      cursor = end;
      continue;
    }

    if (
      source.startsWith("</", open)
      || source.startsWith("<!", open)
      || source.startsWith("<?", open)
    ) {
      const end = findTagEnd(source, open);

      if (end === -1) {
        output += source.slice(open);
        break;
      }

      output += source.slice(open, end + 1);
      cursor = end + 1;
      continue;
    }

    const end = findTagEnd(source, open);

    if (end === -1) {
      diagnostics.push(createDiagnostic(
        source,
        filename,
        open,
        "error",
        "VD_COMPILER_UNCLOSED_TAG",
        "Template contains an unclosed start tag"
      ));
      output += source.slice(open);
      break;
    }

    const tagSource = source.slice(open, end + 1);
    const compiledTag = compileStartTag(
      tagSource,
      open,
      source,
      filename,
      accessibilityContext
    );

    output += compiledTag.html;
    diagnostics.push(...compiledTag.diagnostics);
    metadata.push(...compiledTag.metadata);
    ast.children.push(compiledTag.ast);
    cursor = end + 1;

    const { tagName, preserveText, selfClosing } = compiledTag.ast;

    if (tagName === "plaintext" || RAW_TEXT_TAGS.has(tagName) || RCDATA_TAGS.has(tagName)) {
      const closeStart = tagName === "plaintext"
        ? source.length
        : findRawTextEnd(lowerSource, tagName, cursor);

      if (RCDATA_TAGS.has(tagName) && !preserveText) {
        const interpolation = findUnescapedInterpolation(source, cursor, closeStart);
        if (interpolation !== -1) {
          diagnostics.push(createDiagnostic(
            source, filename, interpolation, "warning",
            "VD_COMPILER_RCDATA_INTERPOLATION",
            tagName === "textarea"
              ? "Interpolation in textarea stays literal; bind editable content with vd-model"
              : "Interpolation in title stays literal; use vd-text for a dynamic title"
          ));
        }
      }

      output += source.slice(cursor, closeStart);
      cursor = closeStart;
    } else if (preserveText && !selfClosing && !VOID_TAGS.has(tagName)) {
      const closeStart = findPreservedContentEnd(source, lowerSource, tagName, cursor, filename, diagnostics);
      output += source.slice(cursor, closeStart);
      cursor = closeStart;
    }
  }

  const result = runTemplateOptimizers({
    html: output,
    ast,
    metadata,
    diagnostics
  }, {
    filename,
    mode,
    source
  }, options.optimizers);

  if (mode !== "production") {
    return result;
  }

  return {
    ...result,
    metadata: result.metadata.map(
      stripDevelopmentMetadata
    ) as DirectiveMetadata[]
  };
}

/** Compiles the start tag. */
function compileStartTag(
  tagSource: string,
  sourceOffset: number,
  fullSource: string,
  filename: string,
  accessibilityContext: AccessibilityContext
): CompiledStartTag {
  const parsed = parseStartTag(tagSource, sourceOffset);
  const diagnostics: CompilerDiagnostic[] = [];
  const metadata: DirectiveMetadata[] = [];
  const replacements: AttributeReplacement[] = [];
  const seenDirectives = new Set<string>();

  diagnostics.push(...createAccessibilityDiagnostics(
    parsed,
    fullSource,
    filename,
    accessibilityContext
  ));

  parsed.attributes.forEach(attribute => {
    validateStaticUrl(attribute, fullSource, filename, diagnostics);

    const compiled = compileDirectiveName(attribute.name);

    if (!compiled) return;

    if ("error" in compiled) {
      diagnostics.push(createDiagnostic(
        fullSource,
        filename,
        attribute.start,
        "error",
        compiled.code,
        compiled.error
      ));
      return;
    }

    const decoded = decodeHtmlValue(attribute.value);
    const value = decoded.value;
    const normalizedName = compiled.name.toLowerCase().replace(/^data-vd-auto-state(?=\.|$)/, "data-vd-request-state");
    if (seenDirectives.has(normalizedName)) {
      diagnostics.push(createDiagnostic(
        fullSource, filename, attribute.start, "warning",
        "VD_COMPILER_DUPLICATE_DIRECTIVE",
        `Duplicate directive "${attribute.name}" normalizes to "${normalizedName}"; keep only one spelling`
      ));
    }
    seenDirectives.add(normalizedName);

    const baseName = compiled.name.split(".")[0]?.slice("data-vd-".length) || "";
    const unsupported = compiled.modifiers.find(modifier => (
      baseName.startsWith("on") ? !EVENT_MODIFIERS.has(modifier.toLowerCase()) : isPreferredDirective(baseName)
    ));
    if (unsupported !== undefined) {
      diagnostics.push(createDiagnostic(
        fullSource, filename, attribute.start, "warning",
        "VD_COMPILER_UNSUPPORTED_MODIFIER",
        `Unsupported modifier ".${unsupported}" on "${attribute.name}"`
      ));
    }

    if (compiled.name === VD.REQUEST && !isNamedRequestRoute(value.trim())) {
      diagnostics.push(createDiagnostic(
        fullSource, filename, attribute.start, "error",
        VD_SECURITY.CODES.REQUEST_ROUTE_URL,
        "vd-request requires a registered route name, not a URL"
      ));
    }

    const expression = getDirectiveExpression(compiled.name, value);
    if (compiled.name === VD.FOR && expression === null) {
      diagnostics.push(createDiagnostic(
        fullSource, filename, attribute.valueStart, "warning",
        "VD_COMPILER_INVALID_FOR",
        'vd-for requires "item in items" or "(item, index) in items"'
      ));
    }
    if (compiled.name === VD.MODEL && (!value.trim() || /[()?!+*/=&|]/.test(value))) {
      diagnostics.push(createDiagnostic(
        fullSource, filename, attribute.valueStart, "warning",
        "VD_COMPILER_MODEL_PATH",
        "vd-model requires a writable state path"
      ));
    }

    if (expression !== null) {
      validateExpression(
        expression.value,
        offset => attribute.valueStart + decoded.offsetAt(expression.start + offset),
        fullSource, filename, diagnostics,
        compiled.name === VD.KEY ? "warning" : "error"
      );
    }

    replacements.push({
      start: attribute.nameStart,
      end: attribute.nameEnd,
      value: compiled.name
    });
    metadata.push({
      type: compiled.type,
      name: compiled.name,
      originalName: attribute.name,
      argument: compiled.argument || "",
      modifiers: compiled.modifiers,
      expression: value,
      offset: attribute.start,
      location: getSourceLocation(fullSource, attribute.start)
    });
  });

  let html = tagSource;

  replacements
    .sort((a, b) => b.start - a.start)
    .forEach(replacement => {
      const localStart = replacement.start - sourceOffset;
      const localEnd = replacement.end - sourceOffset;

      html = (
        html.slice(0, localStart)
        + replacement.value
        + html.slice(localEnd)
      );
    });

  return {
    html,
    diagnostics,
    metadata,
    ast: {
      type: "ElementStart",
      tagName: parsed.tagName,
      selfClosing: parsed.selfClosing,
      offset: sourceOffset,
      attributes: parsed.attributes.map(attribute => ({
        type: "Attribute",
        name: attribute.name,
        value: attribute.value,
        offset: attribute.start
      })),
      preserveText: hasPreservedTextAttribute(parsed.attributes)
    }
  };
}

/** Compiles character data up to the next actual markup token. */
function compileTextSegment(
  source: string,
  sourceOffset: number,
  filename: string,
  budget: InterpolationScanBudget
): CompiledTextSegment {
  const diagnostics: CompilerDiagnostic[] = [];
  const metadata: DirectiveMetadata[] = [];
  let html = "";
  let cursor = sourceOffset;
  const tokens = /{{|<(?:[A-Za-z!?]|\/[A-Za-z])/g;
  tokens.lastIndex = sourceOffset;
  let match: RegExpExecArray | null;

  while ((match = tokens.exec(source)) !== null) {
    const start = match.index;
    if (match[0] !== "{{") {
      return { html: html + source.slice(cursor, start), diagnostics, metadata, end: start };
    }

    const escaped = start > cursor && source[start - 1] === "\\";
    if (start >= budget.lastClose) continue;
    const literalEnd = escaped ? findLiteralInterpolationEnd(source, start + 2, budget) : -1;
    const interpolation = literalEnd === -1
      ? readInterpolation(source, start + 2, budget)
      : { value: "", offsets: [], end: literalEnd + 2 };
    if (!interpolation) {
      if (budget.remaining <= 0 && !budget.reportedLimit) {
        budget.reportedLimit = true;
        diagnostics.push(createDiagnostic(
          source, filename, start, "error", "VD_COMPILER_INTERPOLATION_LIMIT",
          "Too many rescans of malformed interpolation; close or escape literal delimiters"
        ));
      }
      continue;
    }

    const { value, offsets, end } = interpolation;
    html += source.slice(cursor, escaped ? start - 1 : start);
    cursor = end;
    tokens.lastIndex = end;

    if (escaped) {
      // A quoted tag in an escaped interpolation is text, not active markup.
      // Preserve authored character references; escape only literal tag opens.
      html += source.slice(start, end).replace(/</g, "&lt;");
      continue;
    }

    const expression = value.trim();
    const expressionStart = value.indexOf(expression);
    if (!expression) {
      diagnostics.push(createDiagnostic(
        source, filename, start, "error", "VD_COMPILER_EMPTY_INTERPOLATION",
        "Text interpolation requires an expression"
      ));
      html += source.slice(start, end);
      continue;
    }

    validateExpression(
      expression,
      offset => offsets[expressionStart + Math.min(offset, expression.length)] ?? end - 2,
      source, filename, diagnostics, "error"
    );
    html += `<span ${VD.TEXT}="${escapeAttribute(expression)}"></span>`;
    metadata.push({
      type: "interpolation",
      name: VD.TEXT,
      originalName: "{{ }}",
      argument: "",
      modifiers: [],
      expression,
      offset: start,
      location: getSourceLocation(source, start)
    });
  }

  return { html: html + source.slice(cursor), diagnostics, metadata, end: source.length };
}

/** Decodes HTML's character references and input newline/null normalization once. */
function createCharacterReader(source: string, mode: DecodingMode) {
  let value = "";
  const decoder = new EntityDecoder(htmlDecodeTree, point => {
    value += String.fromCodePoint(point);
  });

  return (index: number): { value: string; end: number } => {
    const character = source.charAt(index);
    if (character === "&") {
      value = "";
      decoder.startEntity(mode);
      let consumed = decoder.write(source, index + 1);
      if (consumed === -1) consumed = decoder.end();
      if (consumed > 0) return { value, end: index + consumed };
    }
    if (character === "\r") {
      return { value: "\n", end: index + (source[index + 1] === "\n" ? 2 : 1) };
    }
    return { value: character === "\0" ? "\uFFFD" : character, end: index + 1 };
  };
}

/** Keeps decoded expression offsets mapped to the author-owned HTML source. */
function decodeHtmlValue(source: string, mode = DecodingMode.Attribute) {
  if (!/[&\r\0]/.test(source)) return { value: source, offsetAt: (offset: number) => offset };
  const read = createCharacterReader(source, mode);
  const offsets: number[] = [];
  let value = "";
  let index = 0;

  while (index < source.length) {
    const decoded = read(index);
    for (let i = 0; i < decoded.value.length; i += 1) offsets.push(index);
    value += decoded.value;
    index = decoded.end;
  }
  return { value, offsetAt: (offset: number) => offsets[offset] ?? source.length };
}

/** Reads an interpolation without mistaking comparisons or quoted braces for HTML/delimiters. */
function readInterpolation(source: string, start: number, budget: InterpolationScanBudget) {
  const read = createCharacterReader(source, DecodingMode.Legacy);
  const offsets: number[] = [];
  // A template literal may contain a nested expression with its own string quotes.
  const frames = [{ quote: "", braces: 0, escaped: false, dollar: false }];
  let value = "";
  let index = start;

  while (index <= budget.lastClose && budget.remaining > 0) {
    const frame = frames[frames.length - 1];
    if (!frame) break;
    if (frames.length === 1 && !frame.quote && frame.braces === 0 && source.startsWith("}}", index)) {
      offsets.push(index);
      return { value, offsets, end: index + 2 };
    }
    // Adjacent openers outside a quote cannot form a valid expression.
    // Leave this unmatched opener literal and let the next candidate be read.
    if (!frame.quote && source.startsWith("{{", index)) return null;
    // A closing tag outside a string cannot be part of a valid expression.
    if (!frame.quote && source.startsWith("</", index)) break;

    const decoded = read(index);
    budget.remaining -= decoded.end - index;
    for (const character of decoded.value) {
      const current = frames[frames.length - 1];
      if (!current) break;
      if (current.quote) {
        if (current.escaped) {
          current.escaped = false;
        } else if (character === "\\") {
          current.escaped = true;
          current.dollar = false;
        } else if (character === current.quote) {
          current.quote = "";
          current.dollar = false;
        } else if (current.quote === "`" && character === "{" && current.dollar) {
          current.dollar = false;
          frames.push({ quote: "", braces: 1, escaped: false, dollar: false });
        } else {
          current.dollar = character === "$";
        }
      } else if (character === "'" || character === '"' || character === "`") {
        current.quote = character;
      } else if (character === "{") {
        current.braces += 1;
      } else if (character === "}") {
        current.braces = Math.max(0, current.braces - 1);
        if (frames.length > 1 && current.braces === 0) frames.pop();
      }
    }
    for (let i = 0; i < decoded.value.length; i += 1) offsets.push(index);
    value += decoded.value;
    index = decoded.end;
  }

  // Retain source diagnostics for a syntactically incomplete expression with
  // a literal closing delimiter in the same text node (for example {{ "bad }}).
  // An unmatched opener without a delimiter stays literal as before.
  if (budget.remaining <= 0) return null;
  const literalEnd = findLiteralInterpolationEnd(source, start, budget);
  if (literalEnd !== -1) {
    const decoded = decodeHtmlValue(source.slice(start, literalEnd), DecodingMode.Legacy);
    return {
      value: decoded.value,
      offsets: Array.from({ length: decoded.value.length + 1 }, (_, offset) => start + decoded.offsetAt(offset)),
      end: literalEnd + 2
    };
  }

  return null;
}

/** Finds the first literal closer before markup; explicit escapes need no grammar. */
function findLiteralInterpolationEnd(source: string, start: number, budget: InterpolationScanBudget): number {
  if (budget.remaining <= 0) return -1;
  const tokens = /}}|<(?:[A-Za-z!?]|\/[A-Za-z])/g;
  tokens.lastIndex = start;
  const match = tokens.exec(source);
  budget.remaining -= (match?.index ?? source.length) - start + 1;
  return budget.remaining > 0 && match?.[0] === "}}" ? match.index : -1;
}

/** Finds literal, unescaped interpolation delimiters in an RCDATA element. */
function findUnescapedInterpolation(source: string, start: number, end: number): number {
  let index = source.indexOf("{{", start);
  while (index !== -1 && index < end) {
    if (index === start || source[index - 1] !== "\\") return index;
    index = source.indexOf("{{", index + 2);
  }
  return -1;
}

/** Validates one decoded expression while reporting errors on original HTML. */
function validateExpression(
  expression: string,
  sourceOffset: (offset: number) => number,
  source: string,
  filename: string,
  diagnostics: CompilerDiagnostic[],
  severity: CompilerDiagnostic["severity"]
) {
  try {
    parseExpression(expression);
  } catch (error) {
    const syntaxError = error instanceof ExpressionSyntaxError
      ? error
      : new ExpressionSyntaxError(getThrownString(error, "message", "Invalid directive expression"));

    diagnostics.push(createDiagnostic(
      source, filename, sourceOffset(syntaxError.offset), severity,
      syntaxError.code, syntaxError.message
    ));
  }
}

/** Finds a real raw-text/RCDATA closing tag, not a longer name with the same prefix. */
function findRawTextEnd(lowerSource: string, tagName: string, start: number): number {
  const closing = `</${tagName}`;
  let index = lowerSource.indexOf(closing, start);
  while (index !== -1) {
    if (/[\s/>]/.test(lowerSource.charAt(index + closing.length))) return index;
    index = lowerSource.indexOf(closing, index + closing.length);
  }
  return lowerSource.length;
}

/** Preserves the entire vd-pre subtree, including nested elements of the same name. */
function findPreservedContentEnd(
  source: string,
  lowerSource: string,
  tagName: string,
  start: number,
  filename: string,
  diagnostics: CompilerDiagnostic[]
): number {
  const tags = /<(?:[A-Za-z!?]|\/[A-Za-z])/g;
  tags.lastIndex = start;
  let depth = 1;
  let match: RegExpExecArray | null;

  while ((match = tags.exec(source)) !== null) {
    const open = match.index;
    if (source.startsWith("<!--", open)) {
      const end = source.indexOf("-->", open + 4);
      if (end === -1) return source.length;
      tags.lastIndex = end + 3;
      continue;
    }

    const end = findTagEnd(source, open);
    if (end === -1) return source.length;
    tags.lastIndex = end + 1;
    if (source.startsWith("</", open)) {
      const name = lowerSource.slice(open + 2, end).split(/[\s/]/)[0];
      if (name === tagName && --depth === 0) return open;
    } else if (/[A-Za-z]/.test(source.charAt(open + 1))) {
      const parsed = parseStartTag(source.slice(open, end + 1), open);
      // vd-pre suppresses directive compilation, not validation of executable static URLs.
      parsed.attributes.forEach(attribute => validateStaticUrl(attribute, source, filename, diagnostics));
      if (parsed.tagName === "plaintext") return source.length;
      if (RAW_TEXT_TAGS.has(parsed.tagName) || RCDATA_TAGS.has(parsed.tagName)) {
        tags.lastIndex = findRawTextEnd(lowerSource, parsed.tagName, end + 1);
      } else if (parsed.tagName === tagName && !parsed.selfClosing) {
        depth += 1;
      }
    }
  }
  return source.length;
}

/** Evaluates the `hasPreservedTextAttribute()` condition for the supplied input. */
function hasPreservedTextAttribute(attributes: ParsedAttribute[]): boolean {
  return attributes.some(attribute => (
    attribute.name === "vd-pre"
    || attribute.name === VD.PRE
  ));
}

/** Compiles the directive name. */
function compileDirectiveName(name: string): CompiledDirectiveName {
  if (name.startsWith("data-vd-")) {
    return {
      type: "legacy",
      name,
      modifiers: readModifiers(name)
    };
  }

  if (!name.startsWith("vd-")) {
    return null;
  }

  const directive = name.slice(3);

  if (directive.startsWith("on:")) {
    const eventWithModifiers = directive.slice(3);
    const [eventName, ...modifiers] = eventWithModifiers.split(".");

    if (!eventName) {
      return {
        code: "VD_COMPILER_EVENT_NAME",
        error: "vd-on requires an event name, for example vd-on:click"
      };
    }

    return {
      type: "event",
      name: `data-vd-on${eventName}${modifiers.length ? `.${modifiers.join(".")}` : ""}`,
      argument: eventName,
      modifiers
    };
  }

  if (directive.startsWith("bind:")) {
    const bindingName = directive.slice(5);

    if (!BINDING_DIRECTIVES.includes(bindingName)) {
      return {
        code: "VD_COMPILER_BINDING_NAME",
        error: `Unsupported vd-bind target "${bindingName}"`
      };
    }

    return {
      type: "binding",
      name: `data-vd-${bindingName}`,
      argument: bindingName,
      modifiers: []
    };
  }

  const baseName = directive.split(".")[0] || "";

  if (!isPreferredDirective(baseName)) {
    return {
      code: "VD_COMPILER_UNKNOWN_DIRECTIVE",
      error: `Unknown VeloDom directive "${name}"`
    };
  }

  return {
    type: "directive",
    name: `data-vd-${normalizeDirectiveAlias(directive)}`,
    modifiers: readModifiers(directive)
  };
}

/** Normalizes the directive alias. */
function normalizeDirectiveAlias(directive: string) {
  if (directive === "auto-state") return "request-state";

  if (directive.startsWith("auto-state.")) {
    return `request-state${directive.slice("auto-state".length)}`;
  }

  return directive;
}

/** Parses the start tag. */
function parseStartTag(tagSource: string, sourceOffset: number): ParsedStartTag {
  let index = 1;

  while (isWhitespace(tagSource[index])) index += 1;

  const tagStart = index;

  while (
    index < tagSource.length
    && !isWhitespace(tagSource[index])
    && tagSource[index] !== ">"
    && tagSource[index] !== "/"
  ) {
    index += 1;
  }

  const tagName = tagSource
    .slice(tagStart, index)
    .toLowerCase();
  const attributes: ParsedAttribute[] = [];

  while (index < tagSource.length) {
    while (isWhitespace(tagSource[index])) index += 1;

    if (
      index >= tagSource.length
      || tagSource[index] === ">"
      || tagSource[index] === "/"
    ) {
      break;
    }

    const nameStart = index;

    while (
      index < tagSource.length
      && !isWhitespace(tagSource[index])
      && tagSource[index] !== "="
      && tagSource[index] !== ">"
      && tagSource[index] !== "/"
    ) {
      index += 1;
    }

    const nameEnd = index;
    const name = tagSource.slice(nameStart, nameEnd);

    while (isWhitespace(tagSource[index])) index += 1;

    let value = "";
    let valueStart = index;

    if (tagSource[index] === "=") {
      index += 1;
      while (isWhitespace(tagSource[index])) index += 1;

      const quote = tagSource[index];

      if (quote === '"' || quote === "'") {
        index += 1;
        valueStart = index;

        while (index < tagSource.length && tagSource[index] !== quote) {
          index += 1;
        }

        value = tagSource.slice(valueStart, index);
        if (tagSource[index] === quote) index += 1;
      } else {
        valueStart = index;

        while (
          index < tagSource.length
          && !isWhitespace(tagSource[index])
          && tagSource[index] !== ">"
        ) {
          index += 1;
        }

        value = tagSource.slice(valueStart, index);
      }
    }

    attributes.push({
      name,
      value,
      start: sourceOffset + nameStart,
      nameStart: sourceOffset + nameStart,
      nameEnd: sourceOffset + nameEnd,
      valueStart: sourceOffset + valueStart
    });
  }

  return {
    tagName,
    attributes,
    offset: sourceOffset,
    selfClosing: /\/\s*>$/.test(tagSource)
  };
}

/** Creates the accessibility context. */
function createAccessibilityContext(source: string): AccessibilityContext {
  return {
    labelTargets: collectLabelTargets(source),
    lastHeadingLevel: 0
  };
}

/** Creates the accessibility diagnostics. */
function createAccessibilityDiagnostics(
  parsed: ParsedStartTag,
  source: string,
  filename: string,
  context: AccessibilityContext
): CompilerDiagnostic[] {
  const tagName = parsed.tagName;
  const attributes = createAttributeLookup(parsed.attributes);
  const diagnostics: CompilerDiagnostic[] = [];

  if (tagName === "img" && !hasAnyAttribute(attributes, [
    "alt",
    "data-vd-alt",
    "vd-alt",
    "vd-bind:alt"
  ])) {
    diagnostics.push(createDiagnostic(
      source,
      filename,
      parsed.offset,
      "warning",
      VD_ACCESSIBILITY.CODES.IMG_ALT,
      "Image elements should provide static or bound alt text"
    ));
  }

  if (
    tagName === "img"
    && hasAnyAttribute(attributes, ["src", "data-vd-src", "vd-src", "vd-bind:src"])
    && !hasAnyAttribute(attributes, ["width", "data-vd-width", "vd-width", "vd-bind:width"])
    && !hasAnyAttribute(attributes, ["height", "data-vd-height", "vd-height", "vd-bind:height"])
  ) {
    diagnostics.push(createDiagnostic(
      source,
      filename,
      parsed.offset,
      "warning",
      VD_ACCESSIBILITY.CODES.IMG_DIMENSIONS,
      "Images should provide width and height to reduce layout shift"
    ));
  }

  if (isFormControl(tagName, attributes) && !hasAccessibleName(attributes, context)) {
    diagnostics.push(createDiagnostic(
      source,
      filename,
      parsed.offset,
      "warning",
      VD_ACCESSIBILITY.CODES.CONTROL_NAME,
      "Form controls should have a label, aria-label, aria-labelledby, or title"
    ));
  }

  if (tagName === "a" && isInteractiveAnchor(attributes) && !hasAnyAttribute(attributes, [
    "href",
    "data-vd-href",
    "vd-href",
    "vd-bind:href"
  ])) {
    diagnostics.push(createDiagnostic(
      source,
      filename,
      parsed.offset,
      "warning",
      VD_ACCESSIBILITY.CODES.ANCHOR_HREF,
      "Interactive anchors should provide static or bound href values"
    ));
  }

  if (hasClickHandler(attributes) && isNonSemanticClickTarget(tagName, attributes)) {
    diagnostics.push(createDiagnostic(
      source,
      filename,
      parsed.offset,
      "warning",
      VD_ACCESSIBILITY.CODES.NON_SEMANTIC_CLICK,
      "Click handlers on non-interactive elements need a semantic role, focus, and keyboard support"
    ));
  }

  const headingLevel = getHeadingLevel(tagName);

  if (headingLevel) {
    if (
      context.lastHeadingLevel
      && headingLevel > context.lastHeadingLevel + 1
    ) {
      diagnostics.push(createDiagnostic(
        source,
        filename,
        parsed.offset,
        "warning",
        VD_ACCESSIBILITY.CODES.HEADING_ORDER,
        "Heading levels should not skip levels"
      ));
    }

    context.lastHeadingLevel = headingLevel;
  }

  return diagnostics;
}

/** Checks a literal URL against the browser-decoded attribute value. */
function validateStaticUrl(
  attribute: ParsedAttribute,
  source: string,
  filename: string,
  diagnostics: CompilerDiagnostic[]
) {
  if (!/^(?:href|xlink:href|src|action|formaction)$/i.test(attribute.name)) return;
  let decoded = decodeHtmlValue(attribute.value).value.replace(/[\t\r\n]/g, "").trimStart();
  while (decoded[0] && decoded[0] <= " ") decoded = decoded.slice(1);
  if (!/^(?:javascript|vbscript):/i.test(decoded)) return;

  diagnostics.push(createDiagnostic(
    source, filename, attribute.start, "error", VD_SECURITY.CODES.JAVASCRIPT_URL,
    "Executable URL schemes are blocked because they can execute injected script"
  ));
}

/** Creates the security diagnostics. */
function createSecurityDiagnostics(
  source: string,
  filename: string
): CompilerDiagnostic[] {
  const diagnostics: CompilerDiagnostic[] = [];

  for (const match of source.matchAll(/<a\b[^>]*\btarget\s*=\s*(["'])_blank\1[^>]*>/gi)) {
    if (/\brel\s*=\s*(["'])[^"']*\bnoopener\b/i.test(match[0])) continue;

    diagnostics.push(createDiagnostic(
      source,
      filename,
      match.index || 0,
      "warning",
      VD_SECURITY.CODES.TARGET_NOOPENER,
      "Links opened in a new tab should include rel=\"noopener\""
    ));
  }

  for (const match of source.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) {
    const attributes = match[1] || "";
    const body = match[2] || "";
    const method = attributes.match(/\bmethod\s*=\s*(["'])(.*?)\1/i)?.[2]
      ?.trim()
      .toLowerCase() || "get";

    if (method === "post" || !/type\s*=\s*(["'])password\1/i.test(body)) {
      continue;
    }

    diagnostics.push(createDiagnostic(
      source,
      filename,
      match.index || 0,
      "error",
      VD_SECURITY.CODES.PASSWORD_GET,
      "Forms containing password fields must use method=\"post\" to avoid URL exposure"
    ));
  }

  for (const match of source.matchAll(/import\.meta\.env\.(VITE_[A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY)[A-Z0-9_]*)/g)) {
    diagnostics.push(createDiagnostic(
      source,
      filename,
      match.index || 0,
      "warning",
      VD_SECURITY.CODES.ENV_SECRET,
      `${match[1]} is exposed to browser code; keep secrets on the server`
    ));
  }

  return diagnostics;
}

/** Collects the label targets. */
function collectLabelTargets(source: string): Set<string> {
  const targets = new Set<string>();
  const pattern = /<label\b[^>]*\bfor\s*=\s*(["'])(.*?)\1/gi;
  let match = pattern.exec(source);

  while (match) {
    if (match[2]) targets.add(match[2]);
    match = pattern.exec(source);
  }

  return targets;
}

/** Creates the attribute lookup. */
function createAttributeLookup(attributes: ParsedAttribute[]): AttributeLookup {
  const lookup: AttributeLookup = new Map();

  attributes.forEach(attribute => {
    lookup.set(attribute.name.toLowerCase(), attribute);
  });

  return lookup;
}

/** Evaluates the `hasAnyAttribute()` condition for the supplied input. */
function hasAnyAttribute(
  attributes: AttributeLookup,
  names: string[]
): boolean {
  return names.some(name => attributes.has(name));
}

/** Returns the attribute value. */
function getAttributeValue(attributes: AttributeLookup, name: string): string {
  return attributes.get(name)?.value || "";
}

/** Evaluates the `isFormControl()` condition for the supplied input. */
function isFormControl(tagName: string, attributes: AttributeLookup): boolean {
  if (!VD_ACCESSIBILITY.FORM_CONTROL_TAGS.includes(tagName)) {
    return false;
  }

  return !(
    tagName === "input"
    && getAttributeValue(attributes, "type").toLowerCase() === "hidden"
  );
}

/** Evaluates the `hasAccessibleName()` condition for the supplied input. */
function hasAccessibleName(
  attributes: AttributeLookup,
  context: AccessibilityContext
): boolean {
  if (hasAnyAttribute(attributes, [
    "aria-label",
    "aria-labelledby",
    "title"
  ])) {
    return true;
  }

  const id = getAttributeValue(attributes, "id");

  return Boolean(id && context.labelTargets.has(id));
}

/** Evaluates the `isInteractiveAnchor()` condition for the supplied input. */
function isInteractiveAnchor(attributes: AttributeLookup): boolean {
  return (
    hasAnyAttribute(attributes, [
      "data-vd-nav",
      "vd-nav"
    ])
    || hasClickHandler(attributes)
  );
}

/** Evaluates the `hasClickHandler()` condition for the supplied input. */
function hasClickHandler(attributes: AttributeLookup): boolean {
  for (const name of attributes.keys()) {
    if (
      name === "data-vd-onclick"
      || name === "vd-on:click"
      || name.startsWith("data-vd-onclick.")
      || name.startsWith("vd-on:click.")
    ) {
      return true;
    }
  }

  return false;
}

/** Evaluates the `isNonSemanticClickTarget()` condition for the supplied input. */
function isNonSemanticClickTarget(
  tagName: string,
  attributes: AttributeLookup
): boolean {
  if (VD_ACCESSIBILITY.INTERACTIVE_TAGS.includes(tagName)) {
    return false;
  }

  const role = getAttributeValue(attributes, "role").toLowerCase();
  const hasValidRole = Boolean(
    role && !VD_ACCESSIBILITY.PRESENTATIONAL_ROLES.includes(role)
  );

  return !(
    hasValidRole
    && attributes.has("tabindex")
    && hasKeyboardHandler(attributes)
  );
}

/** Evaluates the `hasKeyboardHandler()` condition for the supplied input. */
function hasKeyboardHandler(attributes: AttributeLookup): boolean {
  for (const name of attributes.keys()) {
    if (
      VD_ACCESSIBILITY.KEYBOARD_EVENT_PREFIXES.some(prefix => (
        name === prefix || name.startsWith(`${prefix}.`)
      ))
    ) {
      return true;
    }
  }

  return false;
}

/** Returns the heading level. */
function getHeadingLevel(tagName: string): number {
  if (!VD_ACCESSIBILITY.HEADING_TAGS.includes(tagName)) {
    return 0;
  }

  return Number(tagName.slice(1));
}

/** Returns the expression and its offset in the decoded directive value. */
function getDirectiveExpression(name: string, value: string): { value: string; start: number } | null {
  if (name === VD.FOR) {
    const match = value.match(
      /^(\s*(?:\(\s*[\w$]+\s*,\s*[\w$]+\s*\)|[\w$]+)\s+in\s+)(.+)\s*$/
    );
    if (!match?.[1] || !match[2]?.trim()) return null;
    return { value: match[2], start: match[1].length };
  }

  return name.startsWith(VD.ON) || name === VD.KEY || EXPRESSION_DIRECTIVES.has(name)
    ? { value, start: 0 }
    : null;
}

/** Finds the tag end. */
function findTagEnd(source: string, start: number): number {
  let quote = "";

  for (let index = start + 1; index < source.length; index += 1) {
    const char = source[index];

    if (quote) {
      if (char === quote) quote = "";
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (char === ">") return index;
  }

  return -1;
}

/** Reads the modifiers. */
function readModifiers(name: string): string[] {
  return name
    .split(".")
    .slice(1)
    .filter(Boolean);
}

/** Evaluates the `isWhitespace()` condition for the supplied input. */
function isWhitespace(value: string | undefined): boolean {
  return Boolean(value && /\s/.test(value));
}

/** Escapes the attribute. */
function escapeAttribute(value: string) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\r/g, "&#13;");
}

/** Creates the diagnostic. */
function createDiagnostic(
  source: string,
  filename: string,
  offset: number,
  severity: CompilerDiagnostic["severity"],
  code: string,
  message: string
): CompilerDiagnostic {
  return {
    severity,
    code,
    message,
    filename,
    offset,
    location: getSourceLocation(source, offset)
  };
}

/** Strips the development metadata. */
function stripDevelopmentMetadata(entry: DirectiveMetadata): DirectiveMetadata {
  return {
    type: entry.type,
    name: entry.name,
    argument: entry.argument,
    modifiers: entry.modifiers,
    expression: entry.expression
  };
}
