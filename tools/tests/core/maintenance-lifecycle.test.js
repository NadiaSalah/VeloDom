import assert from "node:assert/strict";
import test from "node:test";
import { createLifecycleScope } from "../../../packages/velodom/src/lifecycle.ts";

test("late synchronous cleanup runs immediately and reports its failure without throwing to the disposed owner", async t => {
  const reports=t.mock.method(console,"error",()=>{});
  const lifecycle=createLifecycleScope();
  await lifecycle.dispose();
  let called=0;
  assert.doesNotThrow(()=>lifecycle.context.onCleanup(()=>{
    called++;
    throw new Error("late synchronous release fault");
  }));
  assert.equal(called,1);
  await Promise.resolve();
  assert.ok(reports.mock.calls.length>0);
  assert.match(reports.mock.calls.flatMap(call=>call.arguments).join(" "),/late synchronous release fault/);
  await lifecycle.dispose();
  assert.equal(called,1);
});
