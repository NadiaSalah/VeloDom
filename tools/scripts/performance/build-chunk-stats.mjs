/** Measures emitted JavaScript separately from bundler module attribution. */
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

/** Follow static imports, excluding dynamic-only entry points. */
export function initialChunkFiles(chunks) {
  const byFile = new Map(chunks.map(chunk => [chunk.fileName, chunk]));
  const initial = new Set();
  function visit(file) {
    if (initial.has(file) || !byFile.has(file)) return;
    initial.add(file);
    for (const dependency of byFile.get(file).imports ?? []) visit(dependency);
  }
  for (const chunk of chunks) if (chunk.isEntry) visit(chunk.fileName);
  return initial;
}

/** Read emitted assets independently of build metadata. */
export async function readJavaScriptPayloads(dist) {
  const entries = await readdir(join(dist, "assets"), { withFileTypes: true });
  return Promise.all(entries.filter(entry => entry.isFile() && entry.name.endsWith(".js"))
    .map(async entry => {
      const fileName = "assets/" + entry.name;
      return { fileName, source: await readFile(join(dist, fileName)) };
    }));
}

/** Summarize raw and gzip payloads plus separate rendered-module estimates. */
export function measureBuildChunks(chunks, payloads) {
  const initial = initialChunkFiles(chunks);
  const byFile = new Map(chunks.map(chunk => [chunk.fileName, chunk]));
  const groups = { initial: newGroup(), deferred: newGroup() };
  const hash = createHash("sha256");
  const sorted = [...payloads].sort((a, b) => (a.fileName > b.fileName) - (a.fileName < b.fileName));
  if (!initial.size || sorted.length !== byFile.size || sorted.some(({ fileName }) => !byFile.has(fileName))) {
    throw new Error("Expected build metadata for every emitted JavaScript chunk and its entry");
  }

  for (const { fileName, source } of sorted) {
    const group = groups[initial.has(fileName) ? "initial" : "deferred"];
    group.bytes += source.length;
    group.gzipBytes += gzipSync(source).length;
    hash.update(JSON.stringify([fileName, source.length]));
    hash.update(source);
    for (const { id, renderedBytes } of byFile.get(fileName).modules) {
      const path = id.replaceAll("\\", "/");
      const owner = /(?:^|\/)(?:node_modules|packages)\/velodom\/lib\//.test(path) ? "framework"
        : /^(?:\.\/)?src\//.test(path) ? "application" : "other";
      group.rendered[owner] += renderedBytes;
    }
  }
  return { ...groups, javascriptSha256: hash.digest("hex") };
}

function newGroup() {
  return { bytes: 0, gzipBytes: 0, rendered: { framework: 0, application: 0, other: 0 } };
}
