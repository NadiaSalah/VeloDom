/**
 * ----------------------------------------
 * Module: Compiler Cache Tests
 * ----------------------------------------
 *
 * Verifies deterministic keys, bounded LRU behavior, source invalidation,
 * option isolation, and exact-source diagnostic safety.
 * ----------------------------------------
 */

import assert from "node:assert/strict";
import { Hash } from "node:crypto";
import test from "node:test";
import {
  createCompilerCacheKey,
  createIncrementalCompilerCache
} from "../../../packages/velodom/src/vite-plugin/compiler-cache.ts";

test("compiler cache keys normalize source and isolate compiler options", () => {
  const optimizer = () => undefined;
  const otherOptimizer = () => undefined;

  assert.equal(
    createCompilerCacheKey("<main>\r\nA</main>", {
      mode: "development"
    }),
    createCompilerCacheKey("<main>\nA</main>", {
      mode: "development"
    })
  );
  assert.notEqual(
    createCompilerCacheKey("<main>A</main>", {
      compiler: { optimizers: [{ name: "one", optimize: optimizer }] }
    }),
    createCompilerCacheKey("<main>A</main>", {
      compiler: { optimizers: [{ name: "one", optimize: otherOptimizer }] }
    })
  );
  assert.notEqual(
    createCompilerCacheKey("<main>A</main>", { mode: "development" }),
    createCompilerCacheKey("<main>A</main>", { mode: "production" })
  );
  assert.notEqual(
    createCompilerCacheKey("<main>A</main>", {}, "one.html"),
    createCompilerCacheKey("<main>A</main>", {}, "two.html")
  );
});

test("compiler cache reuses exact work and invalidates changed files", () => {
  const cache = createIncrementalCompilerCache(4);
  let compilations = 0;
  const compile = label => cache.getOrCompile({
    source: `<main>${label}</main>`,
    sourceFile: "C:\\app\\src\\pages\\home\\index.html",
    options: { mode: "development" }
  }, () => ({
    id: ++compilations,
    label
  }));

  const first = compile("Home");
  const warm = compile("Home");

  assert.equal(warm, first);
  assert.equal(compilations, 1);
  assert.deepEqual(cache.getStats(), {
    entries: 1,
    evictions: 0,
    hits: 1,
    invalidations: 0,
    maxEntries: 4,
    misses: 1
  });

  const changed = compile("Changed");

  assert.notEqual(changed, first);
  assert.equal(compilations, 2);
  assert.equal(cache.getStats().invalidations, 1);
  assert.equal(cache.getStats().entries, 1);
  assert.equal(
    cache.invalidate("C:/app/src/pages/home/index.html"),
    1
  );
  assert.equal(cache.getStats().entries, 0);
});

test("compiler cache evicts the least recently used entry", () => {
  const cache = createIncrementalCompilerCache(2);
  let compilations = 0;
  const compile = file => cache.getOrCompile({
    source: `<main>${file}</main>`,
    sourceFile: file,
    options: {}
  }, () => ++compilations);

  compile("a.html");
  compile("b.html");
  compile("a.html");
  compile("c.html");

  assert.equal(cache.getStats().entries, 2);
  assert.equal(cache.getStats().evictions, 1);
  assert.equal(cache.getStats().hits, 1);
  assert.equal(cache.invalidate("b.html"), 0);
  assert.equal(cache.getStats().invalidations, 0);

  compile("b.html");

  assert.equal(compilations, 4);
  assert.equal(cache.getStats().evictions, 2);
});


test("compiler cache hashes each large source only once while isolating normalized variants", () => {
  const cache = createIncrementalCompilerCache(4);
  const source = "<main>\r\n" + "<p>large source</p>\r\n".repeat(3000) + "</main>";
  const file = "src/pages/large/index.html";
  const update = Hash.prototype.update;
  let sourceFeeds = 0;
  Hash.prototype.update = function(value, ...args) {
    if (Buffer.byteLength(value) > 50000) sourceFeeds += 1;
    return update.call(this, value, ...args);
  };
  try {
    let calls = 0;
    const compile = (text, mode) => cache.getOrCompile({
      source: text, sourceFile: file, options: { mode }
    }, () => ++calls);
    assert.equal(compile(source, "development"), 1);
    assert.equal(compile(source, "development"), 1);
    assert.equal(compile(source, "production"), 2);
    // Same normalized identity but distinct physical source offsets.
    assert.equal(compile(source.replaceAll("\r\n", "\n"), "development"), 3);
    assert.equal(compile(source, "production"), 2);
    assert.equal(compile(source + "changed", "development"), 4);
    assert.equal(cache.getStats().entries, 1);
    assert.equal(cache.getStats().invalidations, 1);
    assert.equal(sourceFeeds, 6);
  } finally {
    Hash.prototype.update = update;
  }
});
