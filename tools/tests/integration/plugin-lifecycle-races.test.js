import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../../../packages/velodom/src/index.ts";
import { createPluginManager } from "../../../packages/velodom/src/plugins.ts";
import { installDom, waitFor } from "../../test-support/dom.js";

const restore = installDom();
test.after(restore);
test.beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState({}, "", "/");
});

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

test("destroy promptly fences pending plugin setup and disposes late cleanup once", async () => {
  const gate = deferred();
  const calls = [];
  const manager = createPluginManager([
    () => () => calls.push("early cleanup"),
    async () => {
      calls.push("pending setup");
      await gate.promise;
      return () => calls.push("late cleanup");
    },
    () => { calls.push("later setup"); }
  ]);
  const installing = manager.setup();
  await waitFor(() => assert.ok(calls.includes("pending setup")));
  await manager.destroy();
  assert.deepEqual(calls, ["pending setup", "early cleanup"]);
  await assert.rejects(manager.setup(), /lifecycle is still pending/);
  gate.resolve();
  await installing;
  await manager.destroy();
  assert.deepEqual(calls, ["pending setup", "early cleanup", "late cleanup"]);
  await manager.setup();
  await manager.destroy();
  assert.deepEqual(calls, ["pending setup", "early cleanup", "late cleanup",
    "pending setup", "later setup", "late cleanup", "early cleanup"]);
});

test("cleanup failure does not skip earlier plugins; multiple errors remain visible", async () => {
  const calls = [];
  const first = Error("first failure");
  const second = Error("second failure");
  const manager = createPluginManager([
    () => () => { calls.push("first"); throw first; },
    () => async () => { calls.push("second"); throw second; },
    () => () => calls.push("third")
  ]);
  await manager.setup();
  await assert.rejects(manager.destroy(), error => {
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors, [second, first]);
    return true;
  });
  assert.deepEqual(calls, ["third", "second", "first"]);
  await manager.destroy();
});

test("single rejected cleanup is rethrown and earlier cleanup is still called", async () => {
  const expected = Error("fixture cleanup failure");
  const calls = [];
  const manager = createPluginManager([
    () => () => calls.push("first"),
    () => () => { calls.push("second"); throw expected; }
  ]);
  await manager.setup();
  await assert.rejects(manager.destroy(), error => error === expected);
  assert.deepEqual(calls, ["second", "first"]);
  await manager.setup();
  await assert.rejects(manager.destroy(), error => error === expected);
  assert.deepEqual(calls, ["second", "first", "second", "first"]);
});

test("setup rejection rolls back completed plugins and permits retry", async () => {
  const expected = Error("setup failed");
  const calls = [];
  let fail = true;
  const manager = createPluginManager([
    () => { calls.push("setup:first"); return () => calls.push("cleanup:first"); },
    () => { calls.push("setup:second"); if (fail) throw expected; return () => calls.push("cleanup:second"); }
  ]);
  await assert.rejects(manager.setup(), error => error === expected);
  assert.deepEqual(calls, ["setup:first", "setup:second", "cleanup:first"]);
  fail = false;
  await manager.setup();
  await manager.destroy();
  assert.deepEqual(calls, ["setup:first", "setup:second", "cleanup:first",
    "setup:first", "setup:second", "cleanup:second", "cleanup:first"]);
});

test("app destroy while setup is pending never initializes the old route", async () => {
  const gate = deferred();
  let cleanups = 0;
  let mounts = 0;
  const app = createApp({
    plugins: [async () => { await gate.promise; return () => { cleanups++; }; }],
    adapter: { pages: { html: { home: async () => { mounts++; return "<h1>Home</h1>"; } } } }
  });
  const mounting = app.mount();
  await app.destroy();
  assert.equal(mounts, 0);
  await assert.rejects(app.mount(), /lifecycle is still pending/);
  gate.resolve();
  await mounting;
  assert.equal(mounts, 0);
  assert.equal(cleanups, 1);
  assert.equal(document.querySelector("h1"), null);
  await app.mount();
  assert.equal(mounts, 1);
  await app.destroy();
  assert.equal(cleanups, 2);
});

test("app destroy cancels initial route load without waiting for ignored-abort loader", async () => {
  const gate = deferred();
  let started = false;
  let cleanups = 0;
  const app = createApp({
    plugins: [() => () => { cleanups++; }],
    adapter: { pages: { html: { home: async () => { started = true; await gate.promise; return "<h1>Late</h1>"; } } } }
  });
  const mounting = app.mount();
  await waitFor(() => assert.equal(started, true));
  await app.destroy();
  assert.equal(cleanups, 1);
  gate.resolve();
  await mounting;
  assert.equal(document.querySelector("h1"), null);
});

test("concurrent app mounts await one setup and one initial route load", async () => {
  const pluginGate = deferred();
  const routeGate = deferred();
  let setup = 0;
  let loads = 0;
  let settled = 0;
  const app = createApp({
    plugins: [async () => { setup++; await pluginGate.promise; }],
    adapter: { pages: { html: { home: async () => { loads++; await routeGate.promise; return "<h1>Home</h1>"; } } } }
  });
  const first = app.mount().then(() => { settled++; });
  const second = app.mount().then(() => { settled++; });
  assert.equal(setup, 1);
  pluginGate.resolve();
  await waitFor(() => assert.equal(loads, 1));
  assert.equal(settled, 0);
  routeGate.resolve();
  await Promise.all([first, second]);
  assert.equal(settled, 2);
  assert.equal(loads, 1);
  await app.destroy();
});

test("plugin may await app destroy during setup without blocking future remount", async () => {
  let first = true;
  let cleanups = 0;
  let loads = 0;
  const app = createApp({
    plugins: [async ({app: owner}) => {
      if (first) {
        first = false;
        await owner.destroy();
      }
      return () => { cleanups++; };
    }],
    adapter: { pages: { html: { home: async () => { loads++; return "<h1>Home</h1>"; } } } }
  });
  await app.mount();
  assert.equal(loads, 0);
  assert.equal(cleanups, 1);
  await app.mount();
  assert.equal(loads, 1);
  await app.destroy();
  assert.equal(cleanups, 2);
});

test("setup and rollback errors remain visible and cleanup continues", async () => {
  const setupError = Error("setup failure");
  const cleanupError = Error("rollback failure");
  const calls = [];
  const manager = createPluginManager([
    () => () => calls.push("first"),
    () => () => { calls.push("second"); throw cleanupError; },
    () => { throw setupError; }
  ]);
  await assert.rejects(manager.setup(), error => {
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors, [setupError, cleanupError]);
    return true;
  });
  assert.deepEqual(calls, ["second", "first"]);
});
