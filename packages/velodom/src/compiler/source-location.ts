/**
 * Module: Compiler Source Location
 *
 * Converts offsets to consistent one-based coordinates for tooling.
 */

import type { SourceLocation } from "./types.ts";

/** Returns the line and column of a character offset in its original source. */
export function getSourceLocation(source: string, offset: number): SourceLocation {
  const lines = source.slice(0, offset).split("\n");
  return { line: lines.length, column: (lines.at(-1)?.length ?? 0) + 1 };
}
