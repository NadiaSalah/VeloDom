/** Checks package, runtime, lockfile, current documentation and example version parity. */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { auditVersionContract } from "./version-contract.mjs";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const read = path => readFile(join(root, path), "utf8");
const json = async path => JSON.parse(await read(path));
const workspace = await json("package.json");
const manifests = Object.fromEntries(await Promise.all(
  ["", ...workspace.workspaces].map(async path => [path, await json(`${path ? `${path}/` : ""}package.json`)])
));
const version = manifests["packages/velodom"].version;
const constants = await read("packages/velodom/src/constants.ts");
const references = [{
  path: "tools/test-fixtures/package-consumer/package.json",
  value: (await json("tools/test-fixtures/package-consumer/package.json")).dependencies.velodom
}];
for (const path of [
  "README.md", "docs/README.md", "docs/TODO.md", "docs/RELEASING.md",
  "packages/velodom/README.md", "packages/velodom/AI_CONTEXT.md",
  "packages/velodom/docs/QUICK_START.md", "packages/velodom/docs/AI_GUIDE.md",
  "packages/velodom/docs/SYNTAX_REFERENCE.md", "packages/velodom/docs/FEATURE_INVENTORY.md",
  "packages/velodom/docs/lessons/features/architecture.md"
]) {
  const source = await read(path);
  // Historical changelogs and semantic-version compatibility fixtures are not
  // current release declarations. Only inspect explicit current-version forms.
  for (const match of source.matchAll(/velodom-(\d+\.\d+\.\d+(?:-[\w.-]+)?)\.tgz|(?:npm install velodom@|velodom@\^)(\d+\.\d+\.\d+)|VeloDom (\d+\.\d+\.\d+)|package version (\d+\.\d+\.\d+)|Current source version: `(\d+\.\d+\.\d+)`|velodom:\s*"\^?(\d+\.\d+\.\d+)"/g)) {
    const value = match.slice(1).find(Boolean);
    references.push({ path, value });
  }
}
const errors = auditVersionContract({
  version, manifests, lock: await json("package-lock.json"), references,
  runtimeVersion: constants.match(/FRAMEWORK_VERSION:\s*"([^"]+)"/)?.[1]
});
if (errors.length) {
  console.error(`VeloDom version consistency failed:\n${errors.map(error => `- ${error}`).join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`VeloDom version consistency passed (${version}; ${Object.keys(manifests).length} manifests).`);
}
