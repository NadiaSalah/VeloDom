import assert from "node:assert/strict";
import test from "node:test";
import { initialChunkFiles, measureBuildChunks } from "../../scripts/performance/build-chunk-stats.mjs";

test("measurements distinguish static imports, deferred payload and module ownership", () => {
  const chunks = [
    { fileName: "entry", isEntry: true, imports: ["core"], dynamicImports: ["page"], modules: [
      { id: "virtual:bootstrap", renderedBytes: 100 }
    ] },
    { fileName: "core", imports: ["entry"], modules: [
      { id: "node_modules\\velodom\\lib\\mount.js", renderedBytes: 200 }
    ] },
    { fileName: "page", imports: ["core"], modules: [
      { id: "src/pages/home/index.html", renderedBytes: 300 }
    ] }
  ];
  const assets = chunks.map(({ fileName }) => ({ fileName, source: Buffer.from(fileName) }));
  assert.deepEqual([...initialChunkFiles(chunks)], ["entry", "core"]);
  const report = measureBuildChunks(chunks, assets);
  assert.equal(report.initial.bytes, 9);
  assert.equal(report.deferred.bytes, 4);
  assert.ok(report.initial.gzipBytes > 0);
  assert.deepEqual(report.initial.rendered, { framework: 200, application: 0, other: 100 });
  assert.deepEqual(report.deferred.rendered, { framework: 0, application: 300, other: 0 });
  assert.deepEqual(measureBuildChunks(chunks, assets.toReversed()), report);
  assert.throws(() => measureBuildChunks(chunks, assets.slice(1)), /metadata/);
});
