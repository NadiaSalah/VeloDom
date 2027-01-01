import assert from "node:assert/strict";
import test from "node:test";
import {
  createState,
  createChildState,
  mergeState,
  computed,
  effect,
  mergeExposedMembers,
  watch
} from "../../../packages/velodom/src/reactive.ts";

test("optional derived-state helpers stay local to supplied state", () => {
  const state = createState({
    count: 1
  });
  const doubled = computed(state, current => current.count * 2);
  const changes = [];
  const stopWatching = watch(
    state,
    current => current.count,
    (value, previous) => changes.push([value, previous]),
    { immediate: true }
  );
  const runs = [];
  const stopEffect = effect(state, current => {
    const count = current.count;

    runs.push(`run:${count}`);

    return () => runs.push(`cleanup:${count}`);
  });

  assert.equal(doubled.value, 2);
  state.count = 2;

  assert.equal(doubled.value, 4);
  assert.deepEqual(changes, [
    [1, undefined],
    [2, 1]
  ]);
  assert.deepEqual(runs, [
    "run:1",
    "cleanup:1",
    "run:2"
  ]);

  stopWatching();
  stopEffect();
  doubled.dispose();
  state.count = 3;

  assert.equal(doubled.value, 4);
  assert.deepEqual(changes, [
    [1, undefined],
    [2, 1]
  ]);
  assert.deepEqual(runs, [
    "run:1",
    "cleanup:1",
    "run:2",
    "cleanup:2"
  ]);
});

test("component expose members are callable from local template state", () => {
  const state = createState({
    count: 0
  });

  mergeExposedMembers(state, {
    increment(step = 1) {
      this.count += step;
      return this.count;
    }
  });

  assert.equal(state.increment(2), 2);
  assert.equal(state.count, 2);
});

test("component expose accepts plain object public values", () => {
  const state = createState({});

  mergeExposedMembers(state, {
    label: "Dialog",
    version: 1
  });

  assert.equal(state.label, "Dialog");
  assert.equal(state.version, 1);
});

test("component expose must be a plain object", () => {
  const state = createState({});

  assert.throws(
    () => mergeExposedMembers(state, ["open"]),
    /plain object/
  );
});

test("component expose cannot replace protected state members", () => {
  const state = createState({});

  assert.throws(
    () => mergeExposedMembers(state, {
      components: {}
    }),
    /conflicts with protected state/
  );
});


test("state merges reject all protected keys before applying changes", () => {
  const state = createState({ count: 1, components: {} });
  let notifications = 0;
  state._subscribe(() => notifications++);

  for (const name of ["__proto__", "constructor", "prototype", "components", "_notify", "__vdInjected"]) {
    const incoming = { count: 9, [name]: { polluted: true } };
    assert.throws(() => mergeState(state, { state: incoming }), /protected state/);
    assert.equal(state.count, 1);
    assert.equal(state.polluted, undefined);
    assert.equal(notifications, 0);
    assert.equal(Object.getPrototypeOf(state), Object.prototype);
  }

  mergeState(state, { count: 2 });
  assert.equal(state.count, 2);
  assert.equal(notifications, 1);
});

test("reactive state and child scopes reject prototype manipulation", () => {
  const poisoned = JSON.parse('{"__proto__":{"polluted":true}}');
  assert.throws(() => createState(poisoned), /protected state/);
  const parent = createState({ count: 1 });
  assert.throws(() => createChildState(parent, poisoned), /protected state/);
  const child = createChildState(parent, { label: "Child" });

  try {
    for (const state of [parent, child]) {
      for (const key of ["__proto__", "constructor", "prototype"]) {
        assert.throws(() => Reflect.set(state, key, { polluted: true }), /protected state/);
        assert.throws(() => Object.defineProperty(state, key, { value: {} }), /protected state/);
      }
      assert.equal(Reflect.setPrototypeOf(state, { polluted: true }), false);
      assert.equal(Object.getPrototypeOf(state), Object.prototype);
      assert.equal(state.polluted, undefined);
    }

    // Runtime-owned fields are still writable by the framework.
    parent.components = {};
    parent.emit = () => "ok";
    assert.equal(parent.emit(), "ok");
    assert.equal(child.count, 1);
    parent.count = 2;
    assert.equal(child.count, 2);
  } finally {
    child._dispose();
  }
});

test("component expose rejects protected members before adding any fields", () => {
  const state = createState({});
  assert.throws(() => mergeExposedMembers(state, {
    safe: 1,
    ["__proto__"]: { polluted: true }
  }), /conflicts with protected state/);
  assert.equal(state.safe, undefined);
  assert.equal(state.polluted, undefined);
});
