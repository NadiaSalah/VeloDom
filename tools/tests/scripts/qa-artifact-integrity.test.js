import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyArtifact, writeQaResults } from "../../qa/verify-artifact.mjs";

test("QA artifact verification fails closed on mutable or stale archives", async () => {
  const root = await mkdtemp(join(tmpdir(), "vd-qa-integrity-"));
  const archive = Buffer.from("exact package snapshot");
  const digest = algorithm => createHash(algorithm).update(archive);
  const json = (name, value) => writeFile(join(root, name), JSON.stringify(value));
  try {
    await mkdir(join(root, "node_modules/velodom"), { recursive: true });
    await writeFile(join(root, "velodom.tgz"), archive);
    await json("package.json", { dependencies: { velodom: "file:./velodom.tgz" } });
    await json("package-lock.json", { packages: {
      "node_modules/velodom": { version: "1.0.1", integrity: "sha512-" + digest("sha512").digest("base64") }
    } });
    await json("node_modules/velodom/package.json", { version: "1.0.1" });
    assert.deepEqual(await verifyArtifact(root), {
      version: "1.0.1", tarballSha256: digest("sha256").digest("hex")
    });

    // A package can change bytes at the same filename without changing version.
    await writeFile(join(root, "velodom.tgz"), "changed package snapshot");
    await assert.rejects(verifyArtifact(root), /differs from npm install lock/);
    await writeFile(join(root, "velodom.tgz"), archive);
    await json("node_modules/velodom/package.json", { version: "1.0.0" });
    await assert.rejects(verifyArtifact(root), /version differs/);
    await json("package.json", { dependencies: { velodom: "file:/mutable/original.tgz" } });
    await assert.rejects(verifyArtifact(root), /Rebuild with the QA build script/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("QA result checkpoints replace complete JSON and remove temporary files", async () => {
  const root = await mkdtemp(join(tmpdir(), "vd-qa-results-"));
  try {
    const output = join(root, "result.json");
    await writeQaResults(output, { cases: [1] });
    await writeQaResults(output, { cases: [1, 2] });
    assert.deepEqual(JSON.parse(await readFile(output, "utf8")), { cases: [1, 2] });
    assert.deepEqual(await readdir(root), ["result.json"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
