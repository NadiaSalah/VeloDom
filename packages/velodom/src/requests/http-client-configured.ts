/**
 * ----------------------------------------
 * Module: Configured HTTP Client
 * ----------------------------------------
 *
 * Provides an optional application-owned HTTP boundary over requestJson.
 * Server authorization and CSRF validation remain server responsibilities.
 * ----------------------------------------
 */

import { requestJson, type JsonRequestOptions } from "./http-client.ts";

/** Configuration for an explicitly scoped JSON API client. */
export interface HttpClientOptions {
  /** Root-relative prefix or absolute HTTP(S) base URL, e.g. /api. */
  baseUrl: string;
  /** Fetch cookie policy; defaults to same-origin. */
  credentials?: RequestCredentials;
  /** Optional application-owned CSRF token reader for unsafe methods. */
  getCsrfToken?: () => string | null | undefined;
  /** Header expected by the backend; defaults to X-CSRF-Token. */
  csrfHeader?: string;
}

/** A client bound to one API base, not a global transport. */
export interface HttpClient {
  /** Request an endpoint relative to the configured API base. */
  request(path: string, options?: JsonRequestOptions): Promise<unknown>;
}

/** Create an opt-in JSON client without reading environment variables or storage. */
export function createHttpClient(options: HttpClientOptions): HttpClient {
  const base = normalizeBase(options.baseUrl);
  const credentials = options.credentials ?? "same-origin";
  const csrfHeader = options.csrfHeader ?? "X-CSRF-Token";
  // Validate once rather than discovering an invalid header during a mutation.
  new Headers({ [csrfHeader]: "test" });

  return Object.freeze({
    async request(path: string, requestOptions: JsonRequestOptions = {}) {
      const endpoint = normalizeEndpoint(path);
      const method = String(requestOptions.method || "GET").toUpperCase();
      const headers = { ...requestOptions.headers };
      const headerNames = new Headers(headers);
      if (!["GET", "HEAD", "OPTIONS"].includes(method) && options.getCsrfToken
        && !headerNames.has(csrfHeader)) {
        const token = options.getCsrfToken();
        if (!token) throw new Error("A CSRF token is required for this request");
        headers[csrfHeader] = token;
      }
      // Do not follow redirects with application-supplied security headers.
      return requestJson(`${base}${endpoint}`, {
        ...requestOptions,
        credentials: requestOptions.credentials ?? credentials,
        redirect: "error",
        headers
      });
    }
  });
}

/** Reject ambiguous bases that could leak credentials to a different origin. */
function normalizeBase(value: string) {
  if (typeof value !== "string" || !value || /[\\?#\s]/.test(value)) {
    throw new TypeError("HTTP client baseUrl must be a root-relative path or HTTP(S) URL");
  }
  if (value.startsWith("/") && !value.startsWith("//")) {
    validatePathSegments(value);
    return value.replace(/\/+$/, "");
  }
  if (!/^https?:\/\//i.test(value)) {
    throw new TypeError("HTTP client baseUrl must be a root-relative path or HTTP(S) URL");
  }
  let url: URL;
  try { url = new URL(value); } catch {
    throw new TypeError("HTTP client baseUrl must be a root-relative path or HTTP(S) URL");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new TypeError("HTTP client baseUrl must be an HTTP(S) URL without credentials");
  }
  validatePathSegments(value.replace(/^https?:\/\/[^/]+/i, ""));
  return url.href.replace(/\/+$/, "");
}

/** Keep endpoints inside the chosen base, including encoded traversal attempts. */
function normalizeEndpoint(path: string) {
  if (typeof path !== "string" || !path || /^[a-z][a-z\d+.-]*:/i.test(path)
    || path.startsWith("//") || /[\\#\s]/.test(path)) {
    throw new TypeError("HTTP client endpoint must be a relative API path");
  }
  const pathname = path.split("?")[0] || "";
  validatePathSegments(pathname);
  return `/${path.replace(/^\/+/, "")}`;
}

/** Reject path segments interpreted as navigation or separators by servers. */
function validatePathSegments(path: string) {
  for (const segment of path.split("/")) {
    let decoded: string;
    try { decoded = decodeURIComponent(segment); } catch {
      throw new TypeError("HTTP client path has invalid encoding");
    }
    if (decoded === "." || decoded === ".." || /[/\\%]/.test(decoded)
      || [...decoded].some(char => char < " " || char === "\u007f")) {
      throw new TypeError("HTTP client path cannot contain traversal or encoded separators");
    }
  }
}
