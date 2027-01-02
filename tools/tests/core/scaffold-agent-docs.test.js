import assert from "node:assert/strict";
import { access, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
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
