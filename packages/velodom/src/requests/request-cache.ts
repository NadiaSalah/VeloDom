/**
 * ----------------------------------------
 * Module: Optional Request Cache
 * ----------------------------------------
 *
 * Coordinates explicitly cached GET reads through the existing JSON client.
 * Bounds retained entries, fences invalidated completions, and shares in-flight
 * work without allowing one consumer's cancellation to abort another's read.
 * Private identity and post-write invalidation remain application-owned.
 * ----------------------------------------
 */

import { VD_INTERNAL, VD_OPTIONAL_TOOLS } from "../constants.ts";
import { requestJson, requestJsonWithResponse } from "./http-client.ts";
import type { JsonRequestOptions } from "./http-client.ts";
import type { RequestCache, RequestCacheOptions, UnknownRecord } from "../types.ts";
import { joinSharedRead, type SharedAsyncRead } from "../shared/cancellation.ts";
import { requireRequestUrl } from "../shared/path.ts";

interface CacheEntry {
  baseKey: string;
  expiresAt: number;
  value: unknown;
}

interface PendingRead extends SharedAsyncRead {
  baseKey: string;
}

/**
 * Creates a bounded, opt-in GET cache; mutations use requestJson unchanged.
 * clear() invalidates stored and pending entries without discarding results
 * already awaited by a caller. Use application scope/recovery for private UI.
 */
export function createRequestCache(options: RequestCacheOptions = {}): RequestCache {
  const ttlMs = Number(options.ttlMs ?? VD_OPTIONAL_TOOLS.DEFAULT_CACHE_TTL_MS);
  const maxEntries = options.maxEntries ?? VD_OPTIONAL_TOOLS.DEFAULT_CACHE_MAX_ENTRIES;

  if (!Number.isFinite(ttlMs) || ttlMs < 0) {
    throw new TypeError("VeloDom request cache TTL must be a non-negative finite number");
  }
  if (!Number.isSafeInteger(maxEntries) || maxEntries < 0) {
    throw new TypeError("VeloDom request cache maxEntries must be a non-negative safe integer");
  }
  const entries = new Map<string, CacheEntry>();
  const pending = new Map<string | symbol, PendingRead>();
  let activeScope: string | undefined;
  let nextExpiry = Infinity;

  const synchronizeScope = () => {
    const scope = typeof options.scope === "function" ? options.scope() : (options.scope ?? "");

    if (typeof scope !== "string") throw new TypeError("VeloDom request cache scope must be a string");
    if (scope !== activeScope) {
      activeScope = scope;
      entries.clear();
      pending.clear();
    }
    return scope;
  };

  const prune = () => {
    const now = Date.now();
    if (now < nextExpiry) return;
    nextExpiry = Infinity;
    for (const [key, entry] of entries) {
      if (entry.expiresAt <= now) entries.delete(key);
      else nextExpiry = Math.min(nextExpiry, entry.expiresAt);
    }
  };

  const invalidate = (baseKey: string) => {
    for (const [key, entry] of entries) {
      if (entry.baseKey === baseKey) entries.delete(key);
    }
    for (const [key, read] of pending) {
      if (read.baseKey === baseKey) pending.delete(key);
    }
  };

  return Object.freeze({
    async requestJson(url: RequestInfo | URL, requestOptions: UnknownRecord = {}) {
      const jsonOptions = requestOptions as JsonRequestOptions;
      const signal = jsonOptions.signal;

      if (signal?.aborted) throw createAbortError();
      const scope = synchronizeScope();
      const method = String(jsonOptions.method || VD_OPTIONAL_TOOLS.GET_METHOD).toUpperCase();

      // Request objects carry additional hidden transport state; do not guess it.
      if (maxEntries === 0 || method !== VD_OPTIONAL_TOOLS.GET_METHOD
        || jsonOptions.body !== undefined || (typeof Request !== "undefined" && url instanceof Request)) {
        return requestJson(url, jsonOptions);
      }
      // A custom key must not make an invalid URL look like a valid cache hit.
      const resolvedUrl = requireRequestUrl(String(url));
      const baseKey = typeof options.key === "function"
        ? options.key(url, requestOptions)
        : `${method} ${String(url)}`;

      if (typeof baseKey !== "string") throw new TypeError("VeloDom request cache key must be a string");
      const requestHeaders = new Headers(jsonOptions.headers);
      const scoped = Boolean(scope.trim());
      // Explicit transport policies must reach fetch, not an earlier in-memory
      // response or a shared read. Private requests require app-owned identity.
      if (hasExplicitTransportPolicy(jsonOptions, requestHeaders)
        || (!scoped && (jsonOptions.credentials === "include"
          || requestHeaders.has("authorization") || requestHeaders.has("cookie")
          || requestHeaders.has("proxy-authorization")))) {
        invalidate(baseKey);
        return requestJson(url, jsonOptions);
      }

      const headers = [...requestHeaders.entries()]
        .sort(([left], [right]) => left.localeCompare(right));
      const key = JSON.stringify([scope, baseKey, options.key ? resolvedUrl.origin : resolvedUrl.href, headers, jsonOptions.credentials || "same-origin"]);
      prune();
      const cached = entries.get(key);

      if (cached) {
        entries.delete(key);
        entries.set(key, cached);
        return cached.value;
      }
      // Cookies may change between otherwise identical reads. Only a response
      // explicitly marked public proves retention is safe; do not coalesce cold reads.
      const needsPublic = !scoped && jsonOptions.credentials !== "omit"
        && typeof window !== "undefined" && resolvedUrl.origin === window.location.origin;
      const pendingKey = needsPublic ? Symbol() : key;
      let read = pending.get(pendingKey);

      if (!read) {
        // Saturated tracking bypasses the cache, not the application request.
        if (pending.size >= maxEntries) return requestJson(url, jsonOptions);
        const controller = new AbortController();
        const task: PendingRead = {
          baseKey, controller, consumers: 0,
          promise: Promise.resolve(undefined)
        };
        pending.set(pendingKey, task);
        task.promise = requestJsonWithResponse(url, { ...jsonOptions, signal: controller.signal })
          .then(({ value, response }) => {
            synchronizeScope();
            // Identity, not a reusable key, fences clear() and scope switch-back.
            if (pending.get(pendingKey) === task && !controller.signal.aborted) {
              const expiresAt = cacheExpiry(response.headers, ttlMs, scoped, needsPublic);
              if (expiresAt <= Date.now()) {
                invalidate(baseKey);
                return value;
              }
              prune();
              entries.delete(key);
              entries.set(key, { baseKey, value, expiresAt });
              nextExpiry = Math.min(nextExpiry, expiresAt);
              while (entries.size > maxEntries) {
                const oldest = entries.keys().next().value;
                if (oldest === undefined) break;
                entries.delete(oldest);
              }
            }
            return value;
          }).finally(() => {
            if (pending.get(pendingKey) === task) pending.delete(pendingKey);
          });
        read = task;
      }
      return joinSharedRead(read, signal, () => {
        if (pending.get(pendingKey) === read) pending.delete(pendingKey);
      }, createAbortError);
    },
    clear(baseKey?: string) {
      if (baseKey === undefined) {
        entries.clear();
        pending.clear();
        return;
      }
      invalidate(baseKey);
    },
    get size() {
      synchronizeScope();
      prune();
      return entries.size;
    }
  });
}

/** A caller's explicit transport/cache policy must not be satisfied from memory. */
function hasExplicitTransportPolicy(options: JsonRequestOptions, headers: Headers) {
  return (options.cache !== undefined && options.cache !== "default")
    || headers.has("cache-control") || headers.has("pragma")
    || options.mode !== undefined || options.redirect !== undefined
    || options.integrity !== undefined || options.referrer !== undefined
    || options.referrerPolicy !== undefined;
}

/** Honor retention restrictions and cap the opt-in app TTL at HTTP max-age. */
function cacheExpiry(headers: Headers, ttlMs: number, scoped: boolean, needsPublic: boolean) {
  const control = headers.get("cache-control") || "";
  const vary = (headers.get("vary") || "").split(",").map(name => name.trim().toLowerCase());
  if ((needsPublic && !/(?:^|,)\s*public\s*(?:,|$)/i.test(control))
    || /(?:^|,)\s*(?:no-store|no-cache)\s*(?:=|,|$)/i.test(control)
    || /(?:^|,)\s*no-cache\s*(?:,|$)/i.test(headers.get("pragma") || "")
    || vary.includes("*")
    || (!scoped && (/(?:^|,)\s*private\s*(?:=|,|$)/i.test(control)
      || vary.includes("authorization") || vary.includes("cookie") || headers.has("set-cookie")))) {
    return 0;
  }

  let maxAgeMs = Infinity;
  for (const directive of control.split(",")) {
    if (!/^\s*max-age\s*(?:=|$)/i.test(directive)) continue;
    const match = directive.match(/^\s*max-age\s*=\s*(?:"([0-9]+)"|([0-9]+))\s*$/i);
    const seconds = Number(match?.[1] ?? match?.[2]);
    if (!Number.isSafeInteger(seconds) || seconds < 0) return 0;
    maxAgeMs = Math.min(maxAgeMs, seconds * 1000);
  }
  const age = Number(headers.get("age") || 0);
  if (!Number.isSafeInteger(age) || age < 0) return 0;
  return Date.now() + Math.min(ttlMs > 0 ? ttlMs : Infinity, maxAgeMs - age * 1000);
}

/** Matches the standard cancellation name used by the existing HTTP client. */
function createAbortError() {
  return new DOMException(VD_INTERNAL.REQUEST_ABORT_MESSAGE, VD_INTERNAL.ABORT_ERROR_NAME);
}
