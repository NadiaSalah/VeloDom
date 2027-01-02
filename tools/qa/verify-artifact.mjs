import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

/** Verify the local package snapshot against npm's installed-package lock. */
export async function verifyArtifact(folder) {
  const manifest = JSON.parse(await readFile(resolve(folder, "package.json"), "utf8"));
  const dependency = manifest.dependencies?.velodom;
  assert.equal(dependency, "file:./velodom.tgz", "Rebuild with the QA build script");
  const archive = await readFile(resolve(folder, "velodom.tgz"));
  const lock = JSON.parse(await readFile(resolve(folder, "package-lock.json"), "utf8"));
  const packageLock = lock.packages?.["node_modules/velodom"];
  const integrity = "sha512-" + createHash("sha512").update(archive).digest("base64");
  assert.equal(packageLock?.integrity, integrity, "Archive snapshot differs from npm install lock");
  const installed = JSON.parse(await readFile(resolve(folder, "node_modules/velodom/package.json"), "utf8"));
  assert.equal(installed.version, packageLock.version, "Installed package version differs from npm lock");
  return {
    version: installed.version,
    tarballSha256: createHash("sha256").update(archive).digest("hex")
  };
}

/** Checkpoint complete JSON without exposing a partly written evidence file. */
export async function writeQaResults(path, data) {
  const temporary = path + "." + process.pid + ".tmp";
  try {
    await writeFile(temporary, JSON.stringify(data, null, 2));
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}
