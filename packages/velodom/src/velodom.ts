/**
 * ----------------------------------------
 * Module: Application Factory
 * ----------------------------------------
 *
 * Composes routing, requests, authentication, middleware, plugins, and global
 * error handling behind VeloDom's public createApp API.
 * ----------------------------------------
 */

import { createPageRouter } from "./page-router.ts";
import { VD_ERROR } from "./constants.ts";
import { reportUserActionError } from "./errors/error-reporter.ts";
import { createRequestRuntime } from "./requests/request-router.ts";
import { createPluginManager } from "./plugins.ts";
import type {
  VeloDomApp,
  VeloDomAppOptions
} from "./types.ts";

/** Creates a VeloDom application from injected resources and policies. */
export function createApp(options: VeloDomAppOptions): VeloDomApp {
  const requestRuntime = createRequestRuntime({
    routes: options.routes,
    middleware: options.middleware,
    auth: options.auth,
    hooks: options.requestHooks
  });
  const app = {} as VeloDomApp;
  const router = createPageRouter(
    options.adapter,
    options.router,
    options.errorBoundary || null,
    app, requestRuntime
  );
  const navigate: VeloDomApp["navigate"] = async (path, pagePath) => (
    router.navigate(path, pagePath)
  );
  registerGlobalErrorHandlers();
  const plugins = createPluginManager(
    options.plugins || [],
    () => ({
      app,
      navigate
    })
  );

  let generation = 0;
  let mounting: Promise<unknown> | undefined;
  let destroying: Promise<void> | undefined;

  Object.assign(app, {
    mount() {
      if (mounting) return mounting;
      const owner = generation;
      // Reserve the promise before invoking synchronous plugin setup, which
      // may itself call mount(). Keep the initial setup invocation synchronous.
      let resolveMount!: (value: unknown) => void;
      const task = new Promise<unknown>(resolve => { resolveMount = resolve; })
        .finally(() => { if (mounting === task) mounting = undefined; });
      mounting = task;
      resolveMount((async () => {
        if (destroying) await destroying;
        if (owner !== generation) return;
        await plugins.setup();
        if (owner === generation) return router.init();
      })());
      return task;
    },

    destroy() {
      generation++;
      mounting = undefined;
      return destroying ??= router.destroy().finally(plugins.destroy)
        .finally(() => { destroying = undefined; });
    },
    navigate,
    invalidatePageData: router.invalidatePageData,
    refetchPageData: router.refetchPageData
  });

  return app;
}

let handlersRegistered = false;

/** Registers the global error handlers. */
function registerGlobalErrorHandlers() {
  if (handlersRegistered) return;

  handlersRegistered = true;

  window.addEventListener("error", (event) => {
    reportUserActionError(event?.error || event, {
      code: VD_ERROR.CODES.RUNTIME,
      group: "runtime",
      title: "Unexpected Runtime Error",
      hint: "Inspect the stack location and fix the failing expression or handler.",
      fatal: true
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    event.preventDefault();

    reportUserActionError(event?.reason || event, {
      code: VD_ERROR.CODES.RUNTIME,
      group: "runtime",
      title: "Unhandled Promise Rejection",
      hint: "Await promises in handlers and add try/catch around async logic.",
      fatal: true
    });
  });
}
