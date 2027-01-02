/**
 * Application-owned helper; not a VeloDom export. A static route registry owns
 * the policy, this wrapper defers only a known handler's code until invocation.
 * It caches the import Promise, never request results or session information.
 */
export function lazyHandler(load) {
  let pending;
  return async (params, context = {}) => {
    context.signal?.throwIfAborted();
    // Reserve before invoking load so concurrent/reentrant clients share code.
    const current = pending ??= Promise.resolve().then(load).then(module => {
      if (typeof module.default !== "function") {
        throw new TypeError("Lazy API module must default-export a handler");
      }
      return module.default;
    });
    let handler;
    try {
      handler = await current;
    } catch (error) {
      // A stale failing waiter must not clear a newer in-flight attempt.
      if (pending === current) pending = undefined;
      throw error;
    }
    // Dynamic imports cannot be aborted; never start a cancelled handler.
    context.signal?.throwIfAborted();
    return handler(params, context);
  };
}
