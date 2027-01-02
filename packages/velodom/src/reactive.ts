/**
 * ----------------------------------------
 * Module: Reactive State
 * ----------------------------------------
 *
 * Creates shallow reactive state, inherited child scopes, subscriber cleanup,
 * and guarded component expose merging without business-specific behavior.
 * ----------------------------------------
 */

import { VD_PROTECTED_STATE_KEYS } from "./constants.ts";
import { isPlainObject } from "./shared/object.ts";
import type {
  ComputedValue,
  WatchOptions
} from "./types.ts";

/** Internal subscriber methods attached non-enumerably to reactive state. */
export interface ReactiveStateMethods {
  _subscribe(callback: () => void): () => void;
  _notify(): void;
  _dispose?(): void;
}

/** Combines application state with its reactive subscriber methods. */
export type ReactiveState<T extends object> = T & ReactiveStateMethods;

/** Prototype keys are never valid top-level state members. */
function assertStatePrototypeKey(key: PropertyKey) {
  if (key === "__proto__" || key === "constructor" || key === "prototype") {
    throw new TypeError(`Cannot replace protected state "${key}"`);
  }
}

/** Identifies keys reserved by framework state and component expose APIs. */
function isProtectedMergeKey(key: string) {
  return VD_PROTECTED_STATE_KEYS.includes(key) || key.startsWith("__vd");
}

/** Preserve ordinary state objects without allowing their shape to be polluted. */
const statePrototypeTraps = {
  setPrototypeOf(target: object, prototype: object | null) {
    return Object.getPrototypeOf(target) === prototype;
  },
  defineProperty(target: object, key: PropertyKey, descriptor: PropertyDescriptor) {
    assertStatePrototypeKey(key);
    return Reflect.defineProperty(target, key, descriptor);
  }
};

/** Wraps an object in VeloDom's shallow reactive proxy. */
export function reactive<T extends object>(
  obj: T
): ReactiveState<T> {

  const listeners = new Set<() => void>();
  Reflect.ownKeys(obj).forEach(assertStatePrototypeKey);

  const proxy = new Proxy(obj, {
    ...statePrototypeTraps,

    set(target, key, value) {
      assertStatePrototypeKey(key);
      if (!Reflect.set(target, key, value)) return false;

      listeners.forEach(fn => fn());

      return true;
    }

  });

  Object.defineProperties(proxy, {
    _subscribe: {
      value(fn: () => void) {
        listeners.add(fn);

        return () => {
          listeners.delete(fn);
        };
      }
    },

    _notify: {
      value() {
        listeners.forEach(fn => fn());
      }
    }
  });

  return proxy as ReactiveState<T>;
}

/** Creates independent reactive state from defaults. */
export function createState<T extends object = Record<string, unknown>>(
  defaults: T = {} as T
) {
  return reactive({ ...defaults });
}

/**
 * Creates a small read-only value that recomputes when its state source emits.
 *
 * This intentionally subscribes to the supplied shallow state rather than
 * adding global dependency tracking or a second template language.
 */
export function computed<TState extends object, TValue>(
  state: ReactiveState<TState>,
  getter: (state: TState) => TValue
): ComputedValue<TValue> {
  if (typeof getter !== "function") {
    throw new TypeError("VeloDom computed requires a getter function");
  }

  let value = getter(state);
  let disposed = false;
  const unsubscribe = state._subscribe(() => {
    value = getter(state);
  });

  return Object.freeze({
    get value() {
      return value;
    },
    dispose() {
      if (disposed) return;

      disposed = true;
      unsubscribe();
    }
  });
}

/**
 * Runs a callback when a selected value changes and returns a stop function.
 */
export function watch<TState extends object, TValue>(
  state: ReactiveState<TState>,
  selector: (state: TState) => TValue,
  callback: (value: TValue, previous: TValue | undefined) => void,
  options: WatchOptions = {}
) {
  if (typeof selector !== "function" || typeof callback !== "function") {
    throw new TypeError("VeloDom watch requires selector and callback functions");
  }

  let previous = selector(state);

  if (options.immediate) {
    callback(previous, undefined);
  }

  return state._subscribe(() => {
    const next = selector(state);

    if (Object.is(next, previous)) return;

    const previousValue = previous;

    previous = next;
    callback(next, previousValue);
  });
}

/**
 * Runs an effect now and after state updates, cleaning prior work when needed.
 */
export function effect<TState extends object>(
  state: ReactiveState<TState>,
  callback: (state: TState) => void | (() => void)
) {
  if (typeof callback !== "function") {
    throw new TypeError("VeloDom effect requires a callback function");
  }

  let cleanup: (() => void) | undefined;

  const run = () => {
    cleanup?.();
    cleanup = callback(state) || undefined;
  };
  const unsubscribe = state._subscribe(run);

  try { run(); } catch (error) { unsubscribe(); throw error; }

  return () => {
    unsubscribe();
    cleanup?.();
    cleanup = undefined;
  };
}

/** Creates local reactive state that inherits reads from a parent scope. */
export function createChildState<
  TParent extends object,
  TDefaults extends object = Record<string, unknown>
>(
  parent: ReactiveState<TParent> | null,
  defaults: TDefaults = {} as TDefaults
): ReactiveState<TParent & TDefaults> {
  const listeners = new Set<() => void>();
  const target = { ...defaults };
  Reflect.ownKeys(target).forEach(assertStatePrototypeKey);

  const notify = () => {
    listeners.forEach(fn => fn());
  };

  const unsubscribeParent = parent?._subscribe?.(notify);

  const proxy = new Proxy(target, {
    ...statePrototypeTraps,
    get(target, key) {
      if (key in target) {
        return Reflect.get(target, key);
      }

      return parent
        ? Reflect.get(parent, key)
        : undefined;
    },

    set(target, key, value) {
      assertStatePrototypeKey(key);
      if (!Reflect.set(target, key, value)) return false;
      notify();

      return true;
    },

    has(target, key) {
      return key in target || Boolean(parent && key in parent);
    }
  });

  Object.defineProperties(proxy, {
    _subscribe: {
      value(fn: () => void) {
        listeners.add(fn);

        return () => {
          listeners.delete(fn);
        };
      }
    },

    _notify: {
      value: notify
    },

    _dispose: {
      value() {
        unsubscribeParent?.();
        listeners.clear();
      }
    }
  });

  return proxy as ReactiveState<TParent & TDefaults>;
}

/** Merges a module initialization result into existing reactive state. */
export function mergeState<TState extends object>(
  state: TState,
  result: unknown
): TState {
  const next = (
    result as { state?: unknown } | null | undefined
  )?.state ?? result;

  if (!next || typeof next !== "object" || next === state) {
    return state;
  }

  // Validate the whole merge before notifying listeners or changing any fields.
  for (const name of Object.keys(next)) {
    if (isProtectedMergeKey(name)) {
      throw new TypeError(`Cannot replace protected state "${name}"`);
    }
  }
  Object.assign(state, next);

  return state;
}

/** Adds validated component expose members to local component state. */
export function mergeExposedMembers(
  state: Record<string, unknown>,
  expose: unknown
) {
  if (expose === undefined || expose === null) {
    return state;
  }

  if (!isPlainObject(expose)) {
    throw new TypeError("Component expose must be a plain object");
  }

  for (const name of Object.keys(expose)) {
    if (isProtectedMergeKey(name)) {
      throw new TypeError(
        `Component expose member "${name}" conflicts with protected state`
      );
    }
  }

  Object.entries(expose).forEach(([name, value]) => {
    state[name] = typeof value === "function"
      ? (...args: unknown[]) => Reflect.apply(value, state, args)
      : value;
  });

  return state;
}
