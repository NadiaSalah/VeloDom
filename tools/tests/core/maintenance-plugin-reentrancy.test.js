import assert from "node:assert/strict";
import test from "node:test";
import { createPluginManager } from "../../../packages/velodom/src/plugins.ts";

test("plugin cleanup cannot synchronously reinstall while teardown is starting", async () => {
  let installed=0,cleaned=0,reentrant;
  const manager=createPluginManager([()=>{
    installed++;
    return ()=>{
      cleaned++;
      if(cleaned===1) reentrant=manager.setup().then(
        ()=>"unexpected setup",
        error=>error.message
      );
    };
  }]);
  await manager.setup();
  await manager.destroy();
  assert.match(await reentrant,/lifecycle is still pending/);
  assert.equal(installed,1);
  assert.equal(cleaned,1);
  await manager.setup();
  await manager.destroy();
  assert.equal(installed,2);
  assert.equal(cleaned,2);
});

test("synchronous reentrant destroy from cleanup stays idempotent without waiting for itself",async()=>{
  let cleaned=0;
  const manager=createPluginManager([()=>async()=>{
    cleaned++;
    await manager.destroy();
  }]);
  await manager.setup();
  await manager.destroy();
  assert.equal(cleaned,1);
  await manager.setup();
  await manager.destroy();
  assert.equal(cleaned,2);
});
