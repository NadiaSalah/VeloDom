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

/** Returns whether a navigation target stays on the current application origin. */
export function isAppRelativePath(value: unknown): value is string {
  return Boolean(
    typeof value === "string"
    && value.startsWith("/")
    && !value.startsWith("//")
    && !value.startsWith("/\\")
  );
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
