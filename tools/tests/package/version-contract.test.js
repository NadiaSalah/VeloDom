/** Guards release identity without pinning compatibility fixtures to the current release. */
import assert from "node:assert/strict";
import test from "node:test";
import { auditVersionContract } from "../../scripts/package/version-contract.mjs";

function fixture() {
  return {
    version: "1.2.3", runtimeVersion: "1.2.3",
    manifests: { "": { version: "1.2.3" }, "packages/create": { version: "1.2.3", dependencies: { velodom: "^1.2.3" } } },
    lock: { version: "1.2.3", packages: { "": { version: "1.2.3" }, "packages/create": { version: "1.2.3", dependencies: { velodom: "^1.2.3" } } } },
    references: [{ path: "guide.md", value: "1.2.3" }]
  };
}
test("release identity accepts synchronized manifests and docs", () => {
  assert.deepEqual(auditVersionContract(fixture()), []);
});
test("release identity rejects stale lock, runtime, consumer and guide versions", () => {
  for (const mutate of [
    data => { data.lock.version = "1.0.0"; },
    data => { data.lock.packages["packages/create"].dependencies.velodom = "^1.0.0"; },
    data => { data.manifests["packages/create"].version = "1.0.0"; },
    data => { data.runtimeVersion = "1.0.0"; },
    data => { data.manifests["packages/create"].dependencies.velodom = "^1.0.0"; },
    data => { data.references[0].value = "1.0.0"; }
  ]) {
    const data = fixture();
    mutate(data);
    assert.ok(auditVersionContract(data).length > 0);
  }
});
