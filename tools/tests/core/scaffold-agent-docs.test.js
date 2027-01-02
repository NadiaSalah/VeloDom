import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runVeloDomCli } from "../../../packages/velodom/src/cli.ts";

const packageRoot = fileURLToPath(new URL("../../../packages/velodom/", import.meta.url));

test("offline AI docs are independent of starter, language, and install", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-agent-docs-"));
  try {
    const io = { cwd: root, stdout: () => {}, stderr: message => assert.fail(message) };
    const version = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8")).version;
    for (const starter of ["minimal", "blog", "empty"]) {
      for (const language of ["javascript", "typescript"]) {
        const prefix = `${starter}-${language}`;
        for (const mode of ["agent-docs", "no-agent-docs", "default"]) {
          const name = `${prefix}-${mode}`;
          const flags = mode === "default" ? [] : [`--${mode}`];
          assert.equal(await runVeloDomCli(["create", "project", name, "--template", starter,
            `--${language}`, ...flags, "--no-install", "--no-git"], io), 0);
          const dest = join(root, name);
          const snapshot = join(dest, ".velodom", "agent-docs");
          const agents = await readFile(join(dest, "AGENTS.md"), "utf8");
          const pkg = JSON.parse(await readFile(join(dest, "package.json"), "utf8"));
          await access(join(dest, "src", `main.${language === "javascript" ? "js" : "ts"}`));
          await assert.rejects(access(join(dest, "node_modules")), { code: "ENOENT" });
          if (mode === "agent-docs") {
            assert.equal(await readFile(join(snapshot, "VERSION"), "utf8"), `${version}\n`);
            assert.equal(await readFile(join(snapshot, "AI_CONTEXT.md"), "utf8"), await readFile(join(packageRoot, "AI_CONTEXT.md"), "utf8"));
            const files = await readdir(join(packageRoot, "docs"), { recursive: true, withFileTypes: true });
            for (const file of files.filter(entry => entry.isFile())) {
              const rel = join(file.parentPath.slice(join(packageRoot, "docs").length), file.name);
              assert.deepEqual(await readFile(join(snapshot, "docs", rel)), await readFile(join(packageRoot, "docs", rel)));
            }
            assert.match(agents, /\.velodom\/agent-docs\/AI_CONTEXT\.md/);
            assert.match(agents, /\.velodom\/agent-docs\/VERSION/);
          } else {
            await assert.rejects(access(snapshot), { code: "ENOENT" });
            assert.match(agents, /node_modules\/velodom\/AI_CONTEXT\.md/);
          }
          if (mode !== "agent-docs") {
            const withDocs = JSON.parse(await readFile(join(root, `${prefix}-agent-docs`, "package.json"), "utf8"));
            assert.deepEqual(pkg.dependencies, withDocs.dependencies);
            assert.deepEqual(pkg.devDependencies, withDocs.devDependencies);
            assert.deepEqual(pkg.scripts, withDocs.scripts);
          }
        }
      }
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("conflicting offline-agent choices fail before creating files", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-agent-conflict-"));
  try {
    const errors = [];
    assert.equal(await runVeloDomCli(["create", "project", "bad", "--agent-docs", "--no-agent-docs", "--no-install"], {
      cwd: root, stdout: () => {}, stderr: message => errors.push(message)
    }), 1);
    assert.match(errors.join("\n"), /Cannot use --agent-docs and --no-agent-docs together/);
    assert.deepEqual(await readdir(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

async function createDocsFixture(root, opts = []) {
  const result = await runVeloDomCli(["create", "project", "app", "--template", "empty", "--no-git", "--no-install", ...opts], {
    cwd: root, stdout: () => {}, stderr: message => assert.fail(message)
  });
  assert.equal(result, 0);
  return join(root, "app");
}

async function docsCommand(cwd, command) {
  const output = [], errors = [];
  const exit = await runVeloDomCli(["docs", command, "--json"], {
    cwd, stdout: message => output.push(message), stderr: message => errors.push(message)
  });
  return { exit, data: output.length ? JSON.parse(output.join("\n")) : null, errors };
}

async function mockInstalledDocs(root, version, contents) {
  const pkg = join(root, "node_modules", "velodom");
  await mkdir(join(pkg, "docs"), { recursive: true });
  await writeFile(join(pkg, "package.json"), JSON.stringify({ name: "velodom", version, exports: { "./package.json": "./package.json" } }));
  await writeFile(join(pkg, "AI_CONTEXT.md"), contents);
  await writeFile(join(pkg, "docs", "LESSONS.md"), `Lessons for ${version}`);
}

test("agent-status is read-only; agent-sync can opt in later and preserves user AGENTS", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-agent-sync-"));
  try {
    const app = await createDocsFixture(root);
    const agents = join(app, "AGENTS.md");
    await writeFile(agents, "My application instructions\n");
    const destination = join(app, ".velodom", "agent-docs");
    assert.equal((await docsCommand(app, "agent-status")).data.state, "missing");
    await assert.rejects(access(destination), { code: "ENOENT" });
    assert.deepEqual(await docsCommand(app, "agent-sync").then(x => [x.exit, x.data.state, x.data.updated]), [0, "current", true]);
    assert.equal(await readFile(agents, "utf8"), "My application instructions\n");
    assert.deepEqual(await docsCommand(app, "agent-sync").then(x => [x.exit, x.data.state, x.data.updated]), [0, "current", false]);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("agent-sync selects the project's installed package, handles same-version changes and replaced lessons", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-agent-upgrade-"));
  try {
    const app = await createDocsFixture(root, ["--agent-docs"]);
    const destination = join(app, ".velodom", "agent-docs");
    const agents = await readFile(join(app, "AGENTS.md"), "utf8");
    await mockInstalledDocs(app, "9.0.0", "NEW AI CONTEXT");
    const status = await docsCommand(app, "agent-status");
    assert.equal(status.exit, 1);
    assert.equal(status.data.state, "outdated");
    assert.equal(status.data.sourceVersion, "9.0.0");
    assert.match(await readFile(join(destination, "AI_CONTEXT.md"), "utf8"), /VeloDom AI Context/);
    assert.equal((await docsCommand(app, "agent-sync")).data.state, "current");
    assert.equal(await readFile(join(destination, "VERSION"), "utf8"), "9.0.0\n");
    assert.equal(await readFile(join(destination, "AI_CONTEXT.md"), "utf8"), "NEW AI CONTEXT");
    await assert.rejects(access(join(destination, "docs", "lessons")), { code: "ENOENT" });
    await mockInstalledDocs(app, "9.0.0", "SAME VERSION UPDATED CONTENT");
    assert.equal((await docsCommand(app, "agent-status")).data.state, "outdated");
    assert.equal((await docsCommand(app, "agent-sync")).data.state, "current");
    assert.equal(await readFile(join(destination, "AI_CONTEXT.md"), "utf8"), "SAME VERSION UPDATED CONTENT");
    assert.equal(await readFile(join(app, "AGENTS.md"), "utf8"), agents);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("agent-sync refuses edited, missing, added or unmanaged docs and unsafe paths", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-agent-guard-"));
  try {
    const app = await createDocsFixture(root, ["--agent-docs"]);
    const dest = join(app, ".velodom", "agent-docs");
    const file = join(dest, "AI_CONTEXT.md");
    const original = await readFile(file);
    await mockInstalledDocs(app, "9.0.0", "NEW");
    for (const perturb of [
      async () => { await writeFile(file, "personal edits"); return async () => writeFile(file, original); },
      async () => { await rm(file); return async () => writeFile(file, original); },
      async () => { const extra = join(dest, "personal.md"); await writeFile(extra, "private notes"); return async () => rm(extra); },
      async () => { const extra = join(dest, "personal-dir"); await mkdir(extra); return async () => rm(extra, { recursive: true }); }
    ]) {
      const restore = await perturb();
      assert.equal((await docsCommand(app, "agent-status")).data.state, "modified");
      const result = await docsCommand(app, "agent-sync");
      assert.equal(result.exit, 1);
      assert.equal(result.data.state, "modified");
      assert.equal((await docsCommand(app, "agent-status")).data.state, "modified");
      // Existing content remains untouched until the test restores its own change.
      await restore();
    }
    const lock = join(app, ".velodom", "agent-docs.lock");
    await mkdir(lock);
    const locked = await docsCommand(app, "agent-sync");
    assert.equal(locked.exit, 1);
    assert.match(locked.errors.join("\n"), /EEXIST/);
    assert.deepEqual(await readFile(file), original);
    await access(lock);
    await rm(lock, { recursive: true });
    const owner = join(dest, ".snapshot.json");
    const manifest = await readFile(owner);
    await writeFile(owner, "null");
    assert.equal((await docsCommand(app, "agent-sync")).data.state, "unmanaged");
    assert.equal(await readFile(owner, "utf8"), "null");
    await writeFile(owner, manifest);
    if (process.platform !== "win32") {
      const external = join(root, "do-not-touch");
      await writeFile(external, "outside");
      await rm(file); await symlink(external, file);
      const result = await docsCommand(app, "agent-sync");
      assert.equal(result.exit, 1);
      assert.match(result.errors.join("\n"), /non-regular documentation entry/);
      assert.equal(await readFile(external, "utf8"), "outside");
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});
