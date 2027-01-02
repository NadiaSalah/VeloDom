import assert from "node:assert/strict";
import { chmod, mkdtemp, mkdir, symlink, writeFile, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runVeloDomCli } from "../../../packages/velodom/src/cli.ts";

async function fixture(run) {
  const directory = await mkdtemp(join(tmpdir(), "vd-cli-safety-"));
  const root = join(directory, "project");
  const outside = join(directory, "outside");
  await mkdir(root);
  await mkdir(outside);
  const source = '{"name":"fixture","dependencies":{"velodom":"1.0.1"},"scripts":{"dev":"vite"}}\n';
  await writeFile(join(root, "package.json"), source);
  const cli = args => runVeloDomCli(args, { cwd: root, stdout() {}, stderr() {} });
  try { await run({ root, outside, source, cli }); }
  finally { await rm(directory, { recursive: true, force: true }); }
}

test("create project rejects linked ancestor outside project", async () => fixture(async ({ root, outside, cli }) => {
  await symlink(outside, join(root, "link"), "dir");
  assert.equal(await cli(["create", "link/app", "--yes", "--no-install", "--no-git"]), 1);
  assert.deepEqual(await readdir(outside), []);
}));

test("resource creation refuses linked ancestor and preflights all files", async () => fixture(async ({ root, outside, cli }) => {
  await mkdir(join(root, "src"));
  await symlink(outside, join(root, "src/pages"), "dir");
  assert.equal(await cli(["create", "page", "escape"]), 1);
  assert.deepEqual(await readdir(outside), []);
  await rm(join(root, "src/pages"));
  await mkdir(join(root, "src/pages/partial"), { recursive: true });
  await writeFile(join(root, "src/pages/partial/script.js"), "// owned");
  assert.equal(await cli(["create", "page", "partial"]), 1);
  assert.deepEqual(await readdir(join(root, "src/pages/partial")), ["script.js"]);
  assert.equal(await readFile(join(root, "src/pages/partial/script.js"), "utf8"), "// owned");
}));

test("feature manifest link and dangling link fail before any project write", async () => fixture(async ({ root, outside, source, cli }) => {
  await symlink(outside, join(root, ".velodom"), "dir");
  assert.equal(await cli(["add", "lab"]), 1);
  assert.deepEqual(await readdir(outside), []);
  assert.equal(await readFile(join(root, "package.json"), "utf8"), source);
  await rm(join(root, ".velodom"));
  await mkdir(join(root, ".velodom"));
  await symlink(join(outside, "absent/features.json"), join(root, ".velodom/features.json"));
  assert.equal(await cli(["add", "lab"]), 1);
  assert.equal(await readFile(join(root, "package.json"), "utf8"), source);
}));

test("types and feature preset export reject linked output", async () => fixture(async ({ root, outside, cli }) => {
  await symlink(outside, join(root, "out"), "dir");
  assert.equal(await cli(["types", "--out", "out/types.d.ts"]), 1);
  assert.equal(await cli(["preset", "export", "--out", "out/preset.json"]), 1);
  assert.deepEqual(await readdir(outside), []);
}));

test("feature installer keeps existing empty user files", async () => fixture(async ({ root, source, cli }) => {
  await mkdir(join(root, "tests/unit"), { recursive: true });
  await writeFile(join(root, "tests/unit/project.test.js"), "");
  assert.equal(await cli(["add", "tests", "--unit"]), 1);
  assert.equal(await readFile(join(root, "tests/unit/project.test.js"), "utf8"), "");
  assert.equal(await readFile(join(root, "package.json"), "utf8"), source);
}));

test("feature manifest write failure rolls back created files and package edit", {
  skip: process.platform === "win32" || process.getuid?.() === 0
}, async () => fixture(async ({ root, source, cli }) => {
  const manifestDir = join(root, ".velodom");
  await mkdir(manifestDir);
  await chmod(manifestDir, 0o555);
  try {
    assert.equal(await cli(["add", "tests", "--unit"]), 1);
    assert.equal(await readFile(join(root, "package.json"), "utf8"), source);
    assert.deepEqual(await readdir(manifestDir), []);
    assert.ok(!(await readdir(root)).includes("tests"));
  } finally {
    await chmod(manifestDir, 0o755);
  }
}));
