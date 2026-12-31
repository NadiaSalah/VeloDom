/**
 * ----------------------------------------
 * Module: CLI Build Analysis
 * ----------------------------------------
 *
 * Derives build attribution and advisory suggestions from recorded metadata.
 * Keeping this pure separates report calculations from project inspection.
 * ----------------------------------------
 */

import type {
  VeloDomBuildChunkMetadata,
  VeloDomBuildMetadata
} from "../build-metadata.ts";
import { formatBytes } from "./reporters.ts";
import type { FileSizeReport } from "./types.ts";

/** Select the largest reports without mutating the input. */
export function topSizes(files: FileSizeReport[], count = 5) {
  return [...files]
    .sort((left, right) => right.bytes - left.bytes)
    .slice(0, count);
}

/** Sum the bytes recorded in size reports. */
export function sumSizeReports(files: FileSizeReport[]) {
  return files.reduce((total, file) => total + file.bytes, 0);
}

/** Attribute emitted chunks to routes, components and initial imports. */
export function createBuildAttribution(metadata: VeloDomBuildMetadata | null) {
  if (!metadata) {
    return {
      componentChunks: [],
      initialChunks: [],
      lazyFeatureChunks: [],
      routeChunks: [],
      sharedChunks: []
    };
  }

  const initialNames = findInitialChunkNames(metadata.chunks);
  const importCounts = countChunkImporters(metadata.chunks);
  const matchesModule = (chunk: VeloDomBuildChunkMetadata, pattern: RegExp) => (
    chunk.modules.some(module => pattern.test(module.id))
  );
  const select = (predicate: (chunk: VeloDomBuildChunkMetadata) => boolean) => (
    topSizes(metadata.chunks.filter(predicate).map(toBuildChunkSize))
  );

  return {
    initialChunks: select(chunk => initialNames.has(chunk.fileName)),
    routeChunks: select(chunk => matchesModule(chunk, /(?:^|\/)src\/pages\//)),
    componentChunks: select(chunk => matchesModule(chunk, /(?:^|\/)src\/components\//)),
    lazyFeatureChunks: select(chunk => (
      matchesModule(chunk, /(?:^|\/)(?:src|lib)\/directives\/features\//)
    )),
    sharedChunks: select(chunk => (importCounts.get(chunk.fileName) || 0) > 1)
  };
}

/** Measure duplicated rendered dependency bytes across distinct chunks. */
export function findRepeatedHeavyDependencies(metadata: VeloDomBuildMetadata | null) {
  if (!metadata) return [];

  const dependencies = new Map<string, Map<string, number>>();
  metadata.chunks.forEach(chunk => {
    chunk.modules.forEach(module => {
      const name = readDependencyName(module.id);
      if (!name || module.renderedBytes <= 0) return;

      const chunks = dependencies.get(name) || new Map<string, number>();
      chunks.set(
        chunk.fileName,
        (chunks.get(chunk.fileName) || 0) + module.renderedBytes
      );
      dependencies.set(name, chunks);
    });
  });

  return [...dependencies.entries()].map(([name, chunks]) => {
    const chunkBytes = [...chunks.values()];
    const totalChunkBytes = chunkBytes.reduce((total, bytes) => total + bytes, 0);
    const duplicatedBytes = totalChunkBytes - Math.max(...chunkBytes);

    return {
      chunks: [...chunks.keys()].sort(),
      duplicatedBytes,
      measurement: "rollup-rendered-module-bytes" as const,
      name,
      totalChunkBytes
    };
  }).filter(record => (
    record.chunks.length > 1 && record.duplicatedBytes > 10_000
  )).sort((left, right) => right.duplicatedBytes - left.duplicatedBytes)
    .slice(0, 10);
}

/** Generate advisory suggestions without rewriting application files. */
export function createBuildSuggestions(input: {
  hasBuildMetadata: boolean;
  largestComponents: FileSizeReport[];
  largestJsChunks: FileSizeReport[];
  largestPages: FileSizeReport[];
}) {
  const suggestions: string[] = [];
  const largePage = input.largestPages.find(page => page.bytes > 30_000);
  const largeComponent = input.largestComponents.find(component => component.bytes > 20_000);
  const largeChunk = input.largestJsChunks.find(chunk => chunk.bytes > 120_000);

  if (!input.hasBuildMetadata) {
    suggestions.push(
      "Run a production build with velodom/vite-plugin before requesting chunk attribution."
    );
  }
  if (largePage) {
    suggestions.push(
      `Consider route-level prefetch or splitting "${largePage.name}" because its source is ${formatBytes(largePage.bytes)}.`
    );
  }
  if (largeComponent) {
    suggestions.push(
      `Consider component splitting for "${largeComponent.name}" because its source is ${formatBytes(largeComponent.bytes)}.`
    );
  }
  if (largeChunk) {
    suggestions.push(
      `Review production chunk "${largeChunk.name}" (${formatBytes(largeChunk.bytes)}) for lazy routes or heavy dependencies.`
    );
  }
  return suggestions;
}

/** Follow static imports only; dynamic imports do not load at entry. */
function findInitialChunkNames(chunks: VeloDomBuildChunkMetadata[]) {
  const byName = new Map(chunks.map(chunk => [chunk.fileName, chunk]));
  const initial = new Set<string>();
  const visit = (name: string) => {
    if (initial.has(name)) return;
    initial.add(name);
    byName.get(name)?.imports.forEach(visit);
  };
  chunks.filter(chunk => chunk.isEntry).forEach(chunk => visit(chunk.fileName));
  return initial;
}

/** Count distinct static and dynamic importers of each chunk. */
function countChunkImporters(chunks: VeloDomBuildChunkMetadata[]) {
  const importers = new Map<string, Set<string>>();
  chunks.forEach(chunk => {
    [...chunk.imports, ...chunk.dynamicImports].forEach(imported => {
      const owners = importers.get(imported) || new Set<string>();
      owners.add(chunk.fileName);
      importers.set(imported, owners);
    });
  });
  return new Map([...importers].map(([name, owners]) => [name, owners.size]));
}

/** Convert build metadata into the common CLI size shape. */
function toBuildChunkSize(chunk: VeloDomBuildChunkMetadata): FileSizeReport {
  return {
    bytes: chunk.bytes,
    name: chunk.fileName.split("/").at(-1) || chunk.fileName,
    source: `dist/${chunk.fileName}`
  };
}

/** Read a package name from a normalized node_modules module ID. */
function readDependencyName(id: string) {
  const marker = "node_modules/";
  const index = id.lastIndexOf(marker);
  if (index < 0) return "";

  const clean = id.slice(index + marker.length).replaceAll("\\", "/").replace(/^\.pnpm\//, "");
  if (!clean || clean.startsWith(".")) return "";
  return clean.startsWith("@") ? clean.split("/").slice(0, 2).join("/") : clean.split("/")[0];
}
