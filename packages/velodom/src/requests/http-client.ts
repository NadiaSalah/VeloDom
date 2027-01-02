/**
 * ----------------------------------------
 * Module: JSON HTTP Client
 * ----------------------------------------
 *
 * Sends abortable JSON requests, normalizes response parsing, and exposes
 * structured transport errors without coupling requests to application APIs.
 * ----------------------------------------
 */

import { isPlainObject } from "../shared/object.ts";
import { requireRequestUrl } from "../shared/path.ts";

/** Structured fields accepted by ApiError. */
export interface ApiErrorOptions {
  status?: number;
  url?: string;
  body?: unknown;
  cause?: unknown;
}

/** RequestInit-compatible options with JSON-friendly request bodies. */
export interface JsonRequestOptions extends Omit<
  RequestInit,
  "body" | "headers" | "method"
> {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
}

/** Error carrying HTTP status, URL, response body, and original cause. */
export class ApiError extends Error {
  status: number;
  url: string;
  body: unknown;

  constructor(
    message: string,
    {
      status = 0,
      url = "",
      body = null,
      cause
    }: ApiErrorOptions = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.url = url;
    this.body = body;

    if (cause) {
      this.cause = cause;
    }
  }
}

/** Sends a request and returns its parsed JSON payload or null for HTTP 204. */
export async function requestJson(
  url: RequestInfo | URL,
  options: JsonRequestOptions = {}
): Promise<unknown> {
  return (await requestJsonWithResponse(url, options)).value;
}

/** Internal cache-aware transport retains response headers without changing the public result. */
export async function requestJsonWithResponse(
  url: RequestInfo | URL,
  options: JsonRequestOptions = {}
): Promise<{ value: unknown; response: Response }> {
  const requestUrl = getRequestUrl(url);
  requireRequestUrl(requestUrl);
  const {
    body,
    headers: suppliedHeaders,
    method: suppliedMethod,
    ...fetchOptions
  } = options;
  const source = typeof Request !== "undefined" && url instanceof Request ? url : undefined;
  const method = String(suppliedMethod || source?.method || "GET").toUpperCase();
  const headers: Record<string, string> = { ...(suppliedHeaders ?? (source ? Object.fromEntries(source.headers) : {})) };
  const hasHeader = (name: string) => Object.keys(headers).some(
    key => key.toLowerCase() === name.toLowerCase()
  );
  if (!hasHeader("Accept")) headers.Accept = "application/json";
  const requestOptions: RequestInit = {
    ...fetchOptions,
    redirect: fetchOptions.redirect ?? "error",
    method,
    headers
  };

  if (body !== undefined) {
    if (!hasHeader("Content-Type")) headers["Content-Type"] = "application/json";
    requestOptions.body = typeof body === "string"
      ? body
      : JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(url, requestOptions);
  } catch (error) {
    if (getErrorProperty(error, "name") === "AbortError") {
      throw error;
    }

    throw new ApiError(
      String(
        getErrorProperty(error, "message")
        || `Network request failed for ${requestUrl}`
      ),
      {
        url: requestUrl,
        cause: error
      }
    );
  }

  if (response.status === 204) {
    return { value: null, response };
  }

  const text = await response.text();
  let payload = null;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (error) {
      if (!response.ok) {
        throw new ApiError(
          `Request failed (${response.status}) for ${requestUrl}`,
          {
            status: response.status,
            url: requestUrl,
            body: text,
            cause: error
          }
        );
      }

      throw new ApiError(
        `Expected JSON response from ${requestUrl}`,
        {
          status: response.status,
          url: requestUrl,
          body: text,
          cause: error
        }
      );
    }
  }

  if (!response.ok) {
    const record = isPlainObject(payload)
      ? payload
      : null;
    const message = (typeof record?.message === "string" && record.message)
      || (typeof record?.error === "string" && record.error)
      || `Request failed (${response.status}) for ${requestUrl}`;

    throw new ApiError(message, {
      status: response.status,
      url: requestUrl,
      body: payload
    });
  }

  return { value: payload, response };
}

/** Returns the normalized request URL. */
function getRequestUrl(url: RequestInfo | URL) {
  if (typeof url === "string") return url;
  if (url instanceof URL) return url.href;

  return url.url;
}

/** Returns the error property. */
function getErrorProperty(error: unknown, key: string) {
  if (!error || typeof error !== "object") {
    return undefined;
  }

  return (error as Record<string, unknown>)[key];
}
