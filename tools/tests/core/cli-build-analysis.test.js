import assert from "node:assert/strict";
import test from "node:test";
import {
  createBuildAttribution,
  createBuildSuggestions,
  findRepeatedHeavyDependencies,
  sumSizeReports,
  topSizes
} from "../../../packages/velodom/src/cli/build-analysis.ts";

test("build analysis separates initial imports from lazy chunks", () => {
  const chunk = (fileName, extra = {}) => ({
    fileName, bytes: 10, isEntry: false, imports: [], dynamicImports: [],
    modules: [], ...extra
  });
  const metadata = { chunks: [
    chunk("entry.js", { isEntry: true, imports: ["shared.js"], dynamicImports: ["page.js"] }),
    chunk("shared.js"),
    chunk("page.js", { modules: [{ id: "src/pages/home/index.html", renderedBytes: 1 }] })
  ] };
  const result = createBuildAttribution(metadata);
  assert.deepEqual(result.initialChunks.map(item => item.name), ["entry.js", "shared.js"]);
  assert.deepEqual(result.routeChunks.map(item => item.name), ["page.js"]);
  assert.deepEqual(findRepeatedHeavyDependencies(null), []);
  assert.equal(sumSizeReports(result.initialChunks), 20);
  assert.equal(topSizes(result.initialChunks, 1).length, 1);
  assert.match(createBuildSuggestions({
    hasBuildMetadata: false, largestPages: [], largestComponents: [], largestJsChunks: []
  })[0], /production build/);
});
