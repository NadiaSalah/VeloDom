import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";
import { createPageRouter } from "../../../packages/velodom/src/page-router.ts";
import { installDom } from "../../test-support/dom.js";

// Isolated file: fail the real lazy feature import through Node's module loader,
// without replacing the page router, introducing a production test seam, or
// depending on which feature imports another test cached.
const loader = `
export async function resolve(specifier, context, next) {
  if (specifier === "./directives/features/text.ts") {
    return { url: "data:text/javascript,await globalThis.__vdFeatureFailureGate;throw new Error('test feature chunk unavailable')", shortCircuit: true };
  }
  return next(specifier, context);
}
`;
register("data:text/javascript," + encodeURIComponent(loader), import.meta.url);
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

test("failed directive preparation fences the pending data/module branch before previous cleanup", { timeout: 10000 }, async () => {
  const removeDom = installDom();
  document.body.innerHTML = '<div id="app"></div>';
  const read = deferred(), started = deferred(), cleanup = deferred(), cleanupStarted = deferred(), feature = deferred();
  globalThis.__vdFeatureFailureGate = feature.promise;
  let signal, moduleLoads = 0;
  const router = createPageRouter({ pages: {
    html: { home: async () => "<h1>Home</h1>", slow: async () => "<h1>Slow</h1>" },
    manifests: {
      home: async () => ({ directives: [], features: [] }),
      slow: async () => ({ directives: [], features: ["text"] })
    },
    modules: {
      home: async () => ({ destroy() { cleanupStarted.resolve(); return cleanup.promise; } }),
      slow: async () => { moduleLoads++; return {}; }
    },
    data: { slow: async () => ({ load(ctx) {
      signal = ctx.signal;
      started.resolve();
      return read.promise;
    } }) }
  } }, {}, () => "Safe failure");
  try {
    assert.equal(await router.init(), true);
    const pending = router.navigate("/slow");
    await started.promise;
    feature.resolve();
    await cleanupStarted.promise;
    assert.equal(signal.aborted, true);
    read.resolve({ title: "Late ignored result" });
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(moduleLoads, 0);
    cleanup.resolve();
    await pending;
    assert.equal(document.querySelector("#app").textContent, "Safe failure");
    assert.equal(moduleLoads, 0);
  } finally {
    read.resolve({});
    cleanup.resolve();
    feature.resolve();
    delete globalThis.__vdFeatureFailureGate;
    await router.destroy();
    removeDom();
  }
});
