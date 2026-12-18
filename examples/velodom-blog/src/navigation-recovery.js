/**
 * Recover the showcase from a stale or temporarily unavailable lazy chunk.
 * This is deployment policy, not a framework-wide navigation side effect.
 */
const RECOVERY_KEY = "velodom-learning:chunk-recovery";
const RETRY_WINDOW_MS = 60_000;

/** Recognizes browser module-fetch failures without masking application errors. */
export function isModuleLoadFailure(error) {
  const message = typeof error === "string" ? error : error?.message;
  return typeof message === "string" &&
    /(?:error loading dynamically imported module|failed to fetch dynamically imported module|importing a module script failed|unable to preload css)/i.test(message);
}

/** Builds an accessible fallback and reloads at most once per tab in the retry window. */
export function recoverNavigation(context, browser = window) {
  if (context.phase !== "navigation" || !isModuleLoadFailure(context.error)) return false;

  const section = browser.document.createElement("section");
  section.className = "site-frame py-12";
  section.setAttribute("role", "alert");
  const heading = browser.document.createElement("h1");
  heading.textContent = "This page could not be loaded";
  const message = browser.document.createElement("p");
  message.textContent = "The site may have been updated or your connection interrupted. Reload to try again.";
  const button = browser.document.createElement("button");
  button.type = "button";
  button.className = "btn btn-primary mt-4";
  button.textContent = "Reload page";
  button.addEventListener("click", () => browser.location.reload());
  section.append(heading, message, button);

  // A failed module import can be cached by the browser for the document's
  // lifetime. Reload once to acquire the new entry point, but never loop.
  if (browser.navigator.onLine !== false) {
    try {
      const now = Date.now();
      const previous = browser.sessionStorage.getItem(RECOVERY_KEY);
      // One timestamp bounds recovery across redirects/routes without storing
      // URLs or query parameters. Unknown legacy/corrupt values stay manual.
      if (previous === null || (/^\d+$/.test(previous) && now - Number(previous) > RETRY_WINDOW_MS)) {
        browser.sessionStorage.setItem(RECOVERY_KEY, String(now));
        browser.setTimeout(() => browser.location.reload(), 0);
      }
    } catch {
      // Storage can be disabled; the explicit reload button remains available.
    }
  }
  return section;
}
