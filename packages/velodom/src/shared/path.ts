/**
 * ----------------------------------------
 * Module: Path Utilities
 * ----------------------------------------
 *
 * Normalizes folder conventions and detects protected state segments used by
 * router, adapter, component, and request boundaries.
 * ----------------------------------------
 */

import { VD_PROTECTED_STATE_KEYS } from "../constants.ts";

/** Normalizes an optional same-origin deployment prefix. */
export function normalizeBasePath(value = "/"): string {
  const path = String(value || "/");
  if (!path.startsWith("/") || path.startsWith("//") || /[?#\\]/.test(path)
    || path.split("/").some(segment => segment === "." || segment === "..")) {
    throw new TypeError("Router basePath must be an absolute local path without traversal");
  }
  return path.replace(/\/+$/, "") || "/";
}

/** Converts browser URLs to logical routes without matching partial segments. */
export function stripBasePath(path: string, base: string): string {
  if (base === "/") return path;
  if (path === base || path.startsWith(`${base}?`) || path.startsWith(`${base}#`)) {
    return `/${path.slice(base.length)}`;
  }
  return path.startsWith(`${base}/`) ? path.slice(base.length) : path;
}

/** Converts a logical route to a browser URL for history writes. */
export function addBasePath(path: string, base: string): string {
  return base === "/" ? path : `${base}${path}`;
}

/** Validates a network URL without rewriting the developer's request value. */
export function requireHttpUrl(value: string, base = "https://velodom.invalid/"): URL {
  if (!value || value !== value.trim() || value.startsWith("//")
    || [...value].some(char => char < " " || char === "\u007f" || char === "\\")
    || (/^[a-z][a-z\d+.-]*:/i.test(value) && !/^https?:\/\/[^/]/i.test(value))) {
    throw new TypeError("Expected an unambiguous relative or HTTP(S) URL");
  }

  const url = new URL(value, base);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) {
    throw new TypeError("Expected an HTTP(S) URL without embedded credentials");
  }
  return url;
}

/** Browser fetch resolves relative URLs against document.baseURI; an external base
 * must not silently retarget a relative API request. */
export function requireRequestUrl(value: string): URL {
  const location = typeof window === "undefined" ? undefined : window.location;
  const base = typeof document !== "undefined" ? document.baseURI : location?.href;
  const url = requireHttpUrl(value, base);
  if (location && !/^https?:\/\//i.test(value) && url.origin !== location.origin) {
    throw new TypeError("Relative API URLs must resolve to the application origin");
  }
  return url;
}

/** Returns whether a navigation target stays on the current application origin. */
export function isAppRelativePath(value: unknown): value is string {
  if (typeof value !== "string" || !value.startsWith("/")) return false;
  try { return requireHttpUrl(value).origin === "https://velodom.invalid"; }
  catch { return false; }
}

/** Requests in templates name registered routes, not network destinations. */
export function isNamedRequestRoute(value: string): boolean {
  return Boolean(value && !/[\s\\/:?#]/.test(value)
    && !value.split(".").some(key => ["__proto__", "prototype", "constructor"].includes(key)));
}

/** Normalizes a folder path and rejects traversal segments. */
export function normalizeFolderPath(value: unknown): string {
  const path = String(value || "").trim();

  if (!path || path.includes("..")) {
    return "";
  }

  return path
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/{2,}/g, "/");
}

/** Finds the first protected key referenced by a state path. */
export function findProtectedStatePathKey(value: unknown): string {
  const keys: string[] = String(value || "").match(/[A-Za-z_$][\w$]*/g)
    ?.map(key => key) || [];
  const protectedKeys: readonly string[] = VD_PROTECTED_STATE_KEYS;

  return keys.find(key => (
    key.startsWith("__vd")
    || protectedKeys.includes(key)
  )) || "";
}
