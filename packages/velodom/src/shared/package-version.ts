/**
 * ----------------------------------------
 * Module: Node Package Version Reader
 * ----------------------------------------
 * Reads the package identity for CLI and scaffolding in source and built ESM.
 * Keep this Node-only helper out of browser entry points.
 * ----------------------------------------
 */
import { readFile } from "node:fs/promises";

/** Returns the installed framework version, failing clearly for corrupt metadata. */
export async function readPackageVersion(): Promise<string> {
  const manifest = JSON.parse(await readFile(
    new URL("../../package.json", import.meta.url), "utf8"
  )) as { version?: unknown };
  if (typeof manifest.version !== "string" || !manifest.version.trim()) {
    throw new Error("VeloDom package version is missing.");
  }
  return manifest.version;
}
