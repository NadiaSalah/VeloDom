import assert from "node:assert/strict";
import test from "node:test";
import { lazyHandler } from "../../../examples/lazy-api-delivery/lazy-handler.js";

test("app-owned lazy handler coalesces only code and preserves independent request context", async () => {
  let release, loads = 0, calls = 0;
  const load = lazyHandler(() => {
    loads++;
    return new Promise(resolve => { release = resolve; });
  });
  const first = new AbortController();
  const second = new AbortController();
  const a = load({ id: 1 }, { signal: first.signal, session: "a" });
  const b = load({ id: 2 }, { signal: second.signal, session: "b" });
  await Promise.resolve();
  assert.equal(loads, 1);
  first.abort();
  release({ default: (params, ctx) => {
    calls++;
    return [params.id, ctx.session];
  } });
  await assert.rejects(a, { name: "AbortError" });
  assert.deepEqual(await b, [2, "b"]);
  assert.deepEqual(await load({ id: 3 }, { session: "c" }), [3, "c"]);
  assert.equal(loads, 1);
  assert.equal(calls, 2);
});

test("app-owned lazy handler doesn't initiate import when aborted before invocation", async () => {
  const controller = new AbortController();
  controller.abort();
  let loads = 0;
  const route = lazyHandler(() => { loads++; return { default() {} }; });
  await assert.rejects(route({}, { signal: controller.signal }), { name: "AbortError" });
  assert.equal(loads, 0);
});

test("app-owned lazy handler clears failed loader Promise but retains valid handler after call failure", async () => {
  let loads = 0, calls = 0;
  const route = lazyHandler(() => {
    loads++;
    if (loads === 1) throw new Error("transient loader failure");
    if (loads === 2) return {};
    return { default() { calls++; if (calls === 1) throw new Error("handler failed"); return "ok"; } };
  });
  const first = await Promise.allSettled([route({}), route({})]);
  assert.deepEqual(first.map(result => result.reason.message), ["transient loader failure", "transient loader failure"]);
  assert.equal(loads, 1);
  await assert.rejects(route({}), /must default-export/);
  await assert.rejects(route({}), /handler failed/);
  assert.equal(await route({}), "ok");
  assert.equal(loads, 3);
  assert.equal(calls, 2);
});
