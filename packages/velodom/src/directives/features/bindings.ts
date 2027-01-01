/**
 * ----------------------------------------
 * Module: Binding Directives
 * ----------------------------------------
 *
 * Applies reactive attribute, value, boolean, class, style, and generic
 * attribute bindings while respecting inactive conditional branches.
 * ----------------------------------------
 */

import { VD } from "../../constants.ts";
import { evaluate } from "../expression.ts";
import {
  findAll,
  isConditionallyInactive,
  isInsideForTemplate
} from "../runtime.ts";
import type {
  DirectiveCleanup,
  DirectiveFeatureRuntime,
  DirectiveRoot,
  DirectiveRuntimeContext,
  DirectiveState
} from "../runtime.ts";

/** Applies every normalized binding directive in one runtime subtree. */
export function applyBindings(runtime: DirectiveFeatureRuntime) {
  const {
    root,
    state,
    cleanups,
    context
  } = runtime;

  applyAttributeBinding(root, state, cleanups, context, VD.SRC, "src");
  applyAttributeBinding(root, state, cleanups, context, VD.HREF, "href");
  applyAttributeBinding(root, state, cleanups, context, VD.ALT, "alt");
  applyValueBinding(runtime);
  applyBooleanBinding(runtime, VD.DISABLED, "disabled");
  applyBooleanBinding(runtime, VD.CHECKED, "checked");
  applyClassBinding(runtime);
  applyStyleBinding(runtime);
  applyAttrBinding(runtime);
}

/** Applies the attribute binding. */
function applyAttributeBinding(
  root: DirectiveRoot,
  state: DirectiveState,
  cleanups: DirectiveCleanup[],
  context: DirectiveRuntimeContext,
  directive: string,
  attrName: string
) {
  findAll(root, directive).forEach(el => {
    if (isInsideForTemplate(el, VD.FOR)) return;

    const expression = el.getAttribute(directive) ?? "";
    const update = () => {
      if (isConditionallyInactive(el)) return;

      const value = evaluate(expression, state, null, el, context.props, {
        directive
      });

      if (value === null || value === undefined || value === false) {
        removeAttributeIfPresent(el, attrName);
        return;
      }

      setAttributeIfChanged(el, attrName, String(value));
    };

    update();
    cleanups.push(state._subscribe(update));
  });
}

/** Applies the value binding. */
function applyValueBinding({
  root,
  state,
  cleanups,
  context
}: DirectiveFeatureRuntime) {
  findAll(root, VD.VALUE).forEach(el => {
    if (isInsideForTemplate(el, VD.FOR)) return;

    const expression = el.getAttribute(VD.VALUE) ?? "";
    const update = () => {
      if (isConditionallyInactive(el)) return;

      const value = evaluate(expression, state, null, el, context.props, {
        directive: VD.VALUE
      });
      const input = el as HTMLInputElement;
      const nextValue = String(value ?? "");

      if (input.value !== nextValue) {
        input.value = nextValue;
      }

      setAttributeIfChanged(input, "value", nextValue);
    };

    update();
    cleanups.push(state._subscribe(update));
  });
}

/** Applies the boolean binding. */
function applyBooleanBinding(
  runtime: DirectiveFeatureRuntime,
  directive: string,
  attrName: "checked" | "disabled"
) {
  const {
    root,
    state,
    cleanups,
    context
  } = runtime;

  findAll(root, directive).forEach(el => {
    if (isInsideForTemplate(el, VD.FOR)) return;

    const expression = el.getAttribute(directive) ?? "";
    const update = () => {
      if (isConditionallyInactive(el)) return;

      const value = Boolean(
        evaluate(expression, state, null, el, context.props, {
          directive
        })
      );
      const input = el as HTMLInputElement;

      if (input[attrName] !== value) {
        input[attrName] = value;
      }

      if (value) {
        setAttributeIfChanged(input, attrName, "");
      } else {
        removeAttributeIfPresent(input, attrName);
      }
    };

    update();
    cleanups.push(state._subscribe(update));
  });
}

/** Applies the class binding. */
function applyClassBinding(runtime: DirectiveFeatureRuntime) {
  const {
    root,
    state,
    cleanups,
    context
  } = runtime;

  findAll(root, VD.CLASS).forEach(el => {
    if (isInsideForTemplate(el, VD.FOR)) return;

    const expression = el.getAttribute(VD.CLASS) ?? "";
    let applied = new Set<string>();
    const update = () => {
      if (isConditionallyInactive(el)) return;

      const next = normalizeClassValue(
        evaluate(expression, state, null, el, context.props, {
          directive: VD.CLASS
        })
      );

      applied.forEach(name => {
        if (!next.has(name)) {
          el.classList.remove(name);
        }
      });
      next.forEach(name => {
        if (!applied.has(name)) {
          el.classList.add(name);
        }
      });
      applied = next;
    };

    update();
    cleanups.push(state._subscribe(update));
  });
}

/** Applies the style binding. */
function applyStyleBinding(runtime: DirectiveFeatureRuntime) {
  const {
    root,
    state,
    cleanups,
    context
  } = runtime;

  findAll(root, VD.STYLE).forEach(el => {
    if (isInsideForTemplate(el, VD.FOR)) return;

    const expression = el.getAttribute(VD.STYLE) ?? "";
    let appliedKeys: string[] = [];
    const update = () => {
      if (isConditionallyInactive(el)) return;

      const value = evaluate(
        expression,
        state,
        null,
        el,
        context.props,
        {
          directive: VD.STYLE
        }
      );
      const style = (el as HTMLElement).style;

      if (typeof value === "string") {
        if (style.cssText !== value) {
          style.cssText = value;
        }
        // Remember string-owned declarations so switching to an object removes
        // stale styles, just as switching between two object values does.
        appliedKeys = Array.from({ length: style.length }, (_, index) => style.item(index));
        return;
      }

      if (!value || typeof value !== "object") {
        removeAttributeIfPresent(el, "style");
        appliedKeys = [];
        return;
      }

      const styles = value as Record<string, unknown>;

      appliedKeys.forEach(key => {
        if (!(key in styles)) {
          removeStyleProperty(style, key);
        }
      });

      Object.entries(styles).forEach(([key, styleValue]) => {
        setStylePropertyIfChanged(style, key, String(styleValue ?? ""));
      });

      appliedKeys = Object.keys(styles);
    };

    update();
    cleanups.push(state._subscribe(update));
  });
}

/** Applies the attr binding. */
function applyAttrBinding(runtime: DirectiveFeatureRuntime) {
  const {
    root,
    state,
    cleanups,
    context
  } = runtime;

  findAll(root, VD.ATTR).forEach(el => {
    if (isInsideForTemplate(el, VD.FOR)) return;

    const expression = el.getAttribute(VD.ATTR) ?? "";
    let appliedKeys: string[] = [];
    const update = () => {
      if (isConditionallyInactive(el)) return;

      const value = evaluate(expression, state, null, el, context.props, {
        directive: VD.ATTR
      });

      if (!value || typeof value !== "object") {
        appliedKeys.forEach(key => removeAttributeIfPresent(el, key));
        appliedKeys = [];
        return;
      }

      const attributes = value as Record<string, unknown>;

      appliedKeys.forEach(key => {
        if (!(key in attributes)) {
          removeAttributeIfPresent(el, key);
        }
      });

      // Framework directives are authored by the developer, not created or
      // removed by data-driven attribute maps.
      const entries = Object.entries(attributes).filter(([key]) => (
        !/^(?:data-)?vd-/i.test(key)
      ));
      entries.forEach(([key, attrValue]) => {
        setAttributeValue(el, key, attrValue);
      });

      appliedKeys = entries.map(([key]) => key);
    };

    update();
    cleanups.push(state._subscribe(update));
  });
}

/** Normalizes the class value. */
function normalizeClassValue(value: unknown) {
  const classes = new Set<string>();

  if (typeof value === "string") {
    addClassNames(classes, value);
    return classes;
  }

  if (Array.isArray(value)) {
    value
      .map(normalizeClassValue)
      .forEach(group => {
        group.forEach(name => classes.add(name));
      });
    return classes;
  }

  if (value && typeof value === "object") {
    Object.entries(value).forEach(([name, enabled]) => {
      if (enabled) {
        addClassNames(classes, name);
      }
    });
  }

  return classes;
}

/** Adds the class names. */
function addClassNames(classes: Set<string>, value: string) {
  value
    .split(/\s+/)
    .filter(Boolean)
    .forEach(name => classes.add(name));
}

/** Serializes ARIA booleans as tokens while preserving HTML presence flags. */
function setAttributeValue(el: Element, key: string, value: unknown) {
  if (key.toLowerCase().startsWith("aria-") && typeof value === "boolean") {
    setAttributeIfChanged(el, key, String(value));
    return;
  }

  if (value === null || value === undefined || value === false) {
    removeAttributeIfPresent(el, key);
    return;
  }

  if (value === true) {
    setAttributeIfChanged(el, key, "");
    return;
  }

  setAttributeIfChanged(el, key, String(value));
}

/** Converts JS-style property names without altering case-sensitive CSS variables. */
function toCssProperty(key: string) {
  return key.startsWith("--")
    ? key
    : key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
}

/** Applies the same protection to dedicated and generic attribute bindings. */
function isSafeBoundAttribute(el: Element, name: string, value: string): boolean {
  const attribute = name.toLowerCase();
  if (attribute.startsWith("on") || attribute === "srcdoc") return false;

  // Only check URL-valued attributes. Ordinary text/ARIA/data attributes
  // must keep their original values, including any colons or whitespace.
  if (!/^(?:href|xlink:href|src|action|formaction|poster|data|background|cite|longdesc|manifest|codebase)$/.test(attribute)) {
    return true;
  }

  const tag = el.localName?.toLowerCase();
  if (
    tag === "script" || tag === "object" || tag === "embed"
    || tag === "base"
  ) return false;

  // Match browser URL parsing, including leading controls/whitespace and
  // embedded ASCII tabs or newlines in schemes. Never rewrite the value.
  let url: URL;
  try {
    url = new URL(value, "https://velodom.invalid/");
  } catch {
    return false;
  }
  if (url.protocol === "http:" || url.protocol === "https:") return !url.username && !url.password;

  const link = attribute === "href" && (tag === "a" || tag === "area");
  if (link && /^(?:mailto|tel|sms):$/.test(url.protocol)) return true;

  const image = (
    (tag === "img" && attribute === "src")
    || (tag === "image" && /^(?:href|xlink:href)$/.test(attribute))
    || (tag === "video" && attribute === "poster")
  );
  // Vite can inline image assets, including SVG, as data URLs. Keep these
  // only in image-rendering contexts, never navigable or executable ones.
  if (url.protocol === "data:") return image && /^image\//i.test(url.pathname);
  if (url.protocol === "blob:") return image
    || (attribute === "src" && /^(?:audio|video|source)$/.test(tag || ""))
    || (link && el.hasAttribute("download"));

  return false;
}

/** Sets the attribute if changed; unsafe updates remove stale values. */
function setAttributeIfChanged(
  el: Element,
  name: string,
  value: string
) {
  if (!isSafeBoundAttribute(el, name, value)) {
    removeAttributeIfPresent(el, name);
    return;
  }
  if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

/** Removes the attribute if present. */
function removeAttributeIfPresent(el: Element, name: string) {
  if (el.hasAttribute(name)) {
    el.removeAttribute(name);
  }
}

/** Sets the style property if changed. */
function setStylePropertyIfChanged(
  style: CSSStyleDeclaration,
  key: string,
  value: string
) {
  const property = toCssProperty(key);

  if (style.getPropertyValue(property) !== value) {
    style.setProperty(property, value);
  }
}

/** Removes the style property. */
function removeStyleProperty(style: CSSStyleDeclaration, key: string) {
  const property = toCssProperty(key);

  if (style.getPropertyValue(property) !== "") {
    style.setProperty(property, "");
  }
}
