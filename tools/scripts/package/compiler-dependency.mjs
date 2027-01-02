/**
 * Compiler-only dependency is already integrity-checked by workspace npm ci.
 * Offline consumer audits pack that exact installed version, never a registry
 * substitute or a workspace symlink into the isolated consumer's compiler.
 */
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export async function readLockedCompilerDependency(workspaceRoot) {
  const manifest = JSON.parse(await readFile(join(workspaceRoot, "packages", "velodom", "package.json"), "utf8"));
  const lock = JSON.parse(await readFile(join(workspaceRoot, "package-lock.json"), "utf8"));
  const name = "entities";
  const version = manifest.dependencies?.[name];
  const entry = lock.packages?.[`node_modules/${name}`];
  if (!version || entry?.version !== version || !entry.integrity || entry.dev) {
    throw new Error("Compiler dependency must pin an integrity-locked production version");
  }
  const root = join(workspaceRoot, "node_modules", name);
  await assertPackageIdentity(root, name, version);
  return { root, name, version };
}

export async function assertInstalledCompilerDependency(installedPackageRoot, dependency) {
  const framework = JSON.parse(await readFile(join(installedPackageRoot, "package.json"), "utf8"));
  if (framework.dependencies?.[dependency.name] !== dependency.version) {
    throw new Error("Packed framework omitted or changed its compiler dependency");
  }
  await assertPackageIdentity(join(dirname(installedPackageRoot), dependency.name), dependency.name, dependency.version);
}

async function assertPackageIdentity(root, name, version) {
  const installed = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  if (installed.name !== name || installed.version !== version) {
    throw new Error(`Expected offline dependency ${name}@${version}, found ${installed.name}@${installed.version}`);
  }
}
