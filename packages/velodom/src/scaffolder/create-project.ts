/**
 * ----------------------------------------
 * Module: Project Creation Pipeline
 * ----------------------------------------
 *
 * Copies one starter, composes optional feature installers, generates package
 * metadata, and optionally runs Git, dependency installation, and Vite.
 * ----------------------------------------
 */

import { assertProjectPath } from "../cli/analyzer.ts";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import type { CliContext } from "../cli/types.ts";
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { installApplicationFeatures } from "./features/application-files.ts";
import { readPackageVersion } from "../shared/package-version.ts";
import { writeProjectConfiguration } from "./features/package-files.ts";
import {
  formatPackageScript,
  installDependencies,
  startDevelopmentServer
} from "./package-manager.ts";
import { resolveScaffoldPlan } from "./options.ts";
import type {
  ScaffoldPlan,
  ScaffoldRequest,
  ScaffoldResult
} from "./types.ts";

/** Creates a standalone VeloDom application from one resolved CLI request. */
export async function createVeloDomProject(
  request: ScaffoldRequest
): Promise<ScaffoldResult> {
  const plan = await resolveScaffoldPlan(request);
  await assertProjectPath(request.context.cwd, plan.destination);
  const destinationState = await inspectDestination(plan.destination);
  let generated = false;
  let gitInitialized = false;

  try {
    if (!destinationState.exists) {
      await mkdir(plan.destination, { recursive: true });
      generated = true;
    }

    await copyStarter(plan);
    await normalizeTemplateDotfiles(plan.destination);
    await removeGeneratedMetadata(plan.destination);
    const version = await readPackageVersion();
    await installApplicationFeatures(plan);
    await writeProjectConfiguration(plan, version);
    if (plan.agentDocs) await copyAgentDocumentation(plan, version);
    await writeProjectReadme(plan);

    if (plan.git) {
      gitInitialized = await initializeGit(plan.destination);
      if (!gitInitialized) {
        request.context.stdout("! Git was not available; project creation continued.");
      }
    }
  } catch (error) {
    if (generated) {
      await rm(plan.destination, { recursive: true, force: true });
    }
    throw error;
  }

  request.context.stdout(`✓ Created VeloDom project in ${displayPath(request.context.cwd, plan.destination)}`);
  let dependenciesInstalled = false;

  if (plan.install) {
    try {
      await installDependencies(plan.destination, plan.packageManager);
      dependenciesInstalled = true;
      request.context.stdout("✓ Dependencies installed");
    } catch (error) {
      request.context.stderr(
        `Dependency installation failed; the generated project was kept. ${errorMessage(error)}`
      );
      printNextSteps(request, plan, false);
      throw error;
    }
  }

  printEnabledFeatures(request, plan, gitInitialized);

  if (plan.start && dependenciesInstalled) {
    request.context.stdout("Starting the VeloDom development server…");
    await startDevelopmentServer(plan.destination, plan.packageManager);
    return {
      createdDirectory: plan.destination,
      dependenciesInstalled,
      devServerStarted: true,
      plan
    };
  }

  printNextSteps(request, plan, dependenciesInstalled);
  return {
    createdDirectory: plan.destination,
    dependenciesInstalled,
    devServerStarted: false,
    plan
  };
}

/** Copies the starter. */
async function copyStarter(plan: ScaffoldPlan) {
  await cp(templateDirectory("default"), plan.destination, {
    recursive: true,
    force: true
  });
  await cp(templateDirectory(`starters/${plan.starter}`), plan.destination, {
    recursive: true,
    force: true
  });
}

/** Inspects the destination. */
async function inspectDestination(destination: string) {
  const entries = await readdir(destination).catch(error => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  });

  if (entries?.length) {
    throw new Error(`Refusing to create a project in non-empty folder "${destination}".`);
  }

  return { exists: entries !== null };
}

/** Normalizes the template dotfiles. */
async function normalizeTemplateDotfiles(destination: string) {
  const source = join(destination, "_gitignore");
  const target = join(destination, ".gitignore");
  const exists = await readFile(source, "utf8").catch(error => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  });

  if (exists !== null) await rename(source, target);
  const envSource = join(destination, "_env.example");
  const envExists = await readFile(envSource, "utf8").catch(error => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  });
  if (envExists !== null) await rename(envSource, join(destination, ".env.example"));
}

/** Removes the generated metadata. */
async function removeGeneratedMetadata(destination: string) {
  await Promise.all([
    "package-lock.json",
    "package.json",
    "jsconfig.json",
    "tsconfig.json",
    "vite.config.js",
    "vite.config.ts"
  ].map(file => rm(join(destination, file), { force: true })));
}

/** Attempts optional Git setup without making Git a prerequisite for creation. */
async function initializeGit(cwd: string) {
  return new Promise<boolean>(resolvePromise => {
    const child = spawn("git", ["init"], {
      cwd,
      shell: false,
      stdio: "ignore"
    });

    child.once("error", () => resolvePromise(false));
    child.once("exit", code => resolvePromise(code === 0));
  });
}

/** Copies local package references and records exact ownership for safe updates. */
async function copyAgentDocumentation(plan: ScaffoldPlan, version: string) {
  const source = await readAgentDocsSource(packageDirectory(), version);
  await installAgentDocs(plan.destination, source);

  const agentsFile = join(plan.destination, "AGENTS.md");
  const agents = await readFile(agentsFile, "utf8");
  await writeText(agentsFile, agents.replaceAll("node_modules/velodom/", ".velodom/agent-docs/")
    + "\nThe offline reference has `.velodom/agent-docs/VERSION`. Run `npx vd docs agent-status` before\n"
    + "using it after an upgrade; `npx vd docs agent-sync` updates unchanged files.\n"
    + "Prefer the installed package docs if the local copy is stale or modified.\n");
}

type AgentDocEntry = { path: string; hash: string };
type AgentDocsSource = { version: string; entries: AgentDocEntry[]; files: Map<string, Buffer> };
type AgentDocsStatus = {
  state: "missing" | "current" | "outdated" | "modified" | "unmanaged";
  sourceVersion: string;
  snapshotVersion: string | null;
  issues: string[];
};
const AGENT_MANIFEST = ".snapshot.json";
const AGENT_DIRECTORY = "agent-docs";

/** Inspects or updates opt-in documentation without changing application files. */
export async function runAgentDocsCommand(context: CliContext, sync: boolean, json: boolean): Promise<number> {
  const root = await realpath(context.cwd);
  const source = await projectAgentDocsSource(root);
  const before = await inspectAgentDocs(root, source);
  let status = before;
  let updated = false;
  if (sync && (before.state === "missing" || before.state === "outdated")) {
    await installAgentDocs(root, source);
    status = await inspectAgentDocs(root, source);
    updated = true;
  }
  if (json) context.stdout(JSON.stringify({ ...status, updated }, null, 2));
  else {
    context.stdout(`AI documentation: ${status.state} (snapshot ${status.snapshotVersion || "none"}; package ${status.sourceVersion})`);
    for (const issue of status.issues) context.stdout(`- ${issue}`);
    if (updated) context.stdout("Copied current package references to .velodom/agent-docs/. AGENTS.md and app source were not changed.");
    else if (status.state === "missing" || status.state === "outdated") context.stdout("Run vd docs agent-sync to copy current references.");
    else if (status.state === "modified" || status.state === "unmanaged") context.stdout("No files changed. Preserve your edits and use the installed package documentation.");
  }
  return status.state === "current" || (!sync && status.state === "missing") ? 0 : 1;
}

/** Finds package-local source and compiled references at the same relative depth. */
function packageDirectory() {
  return fileURLToPath(new URL("../../", import.meta.url));
}

/** Resolve the project's actual package rather than guessing from its semver range. */
async function projectAgentDocsSource(root: string): Promise<AgentDocsSource> {
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>; devDependencies?: Record<string, string>;
  };
  if (!manifest.dependencies?.velodom && !manifest.devDependencies?.velodom) {
    throw new Error("Run this command in a VeloDom project with a velodom dependency.");
  }
  let packageRoot: string;
  try {
    packageRoot = dirname(createRequire(join(root, "package.json")).resolve("velodom/package.json"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "MODULE_NOT_FOUND") throw error;
    // Explicit invocation before installation uses the executing scaffolder's package.
    packageRoot = packageDirectory();
  }
  const pkg = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8")) as { name?: unknown; version?: unknown };
  if (pkg.name !== "velodom" || typeof pkg.version !== "string" || !pkg.version.trim()) {
    throw new Error("Cannot identify the VeloDom documentation source version.");
  }
  return readAgentDocsSource(packageRoot, pkg.version);
}

/** Builds a deterministic snapshot and ownership manifest from the package. */
async function readAgentDocsSource(packageRoot: string, version: string): Promise<AgentDocsSource> {
  const files = new Map<string, Buffer>();
  const entries: AgentDocEntry[] = [];
  await collectAgentDocs(packageRoot, "docs", entries, files);
  await collectAgentDocs(packageRoot, "AI_CONTEXT.md", entries, files);
  const marker = Buffer.from(`${version}\n`);
  files.set("VERSION", marker);
  entries.push({ path: "VERSION", hash: hashDoc(marker) });
  return { version, entries: sortAgentEntries(entries), files };
}

/** Never follow links or accept special files in a managed snapshot. */
async function collectAgentDocs(root: string, path: string, entries: AgentDocEntry[], files?: Map<string, Buffer>) {
  const target = join(root, path);
  const stat = await lstat(target);
  if (stat.isDirectory() && !stat.isSymbolicLink()) {
    entries.push({ path, hash: "directory" });
    for (const name of await readdir(target)) {
      await collectAgentDocs(root, `${path}/${name}`, entries, files);
    }
  } else if (stat.isFile() && !stat.isSymbolicLink()) {
    const bytes = await readFile(target);
    entries.push({ path, hash: hashDoc(bytes) });
    files?.set(path, bytes);
  } else {
    throw new Error(`Refusing non-regular documentation entry: ${path}`);
  }
}

/** Hashes exact file bytes without normalizing line endings. */
function hashDoc(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}

/** Orders entries identically across filesystems. */
function sortAgentEntries(entries: AgentDocEntry[]) {
  return entries.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

/** Compares names and content hashes, including empty directories. */
function sameEntries(left: AgentDocEntry[], right: AgentDocEntry[]) {
  return JSON.stringify(sortAgentEntries(left)) === JSON.stringify(sortAgentEntries(right));
}

/** Reads metadata without following links, treating only absence as optional. */
async function optionalStat(path: string) {
  return lstat(path).catch(error => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  });
}

/** Checks ownership and freshness without writing any files. */
async function inspectAgentDocs(root: string, source: AgentDocsSource): Promise<AgentDocsStatus> {
  const parent = join(root, ".velodom");
  const destination = join(parent, AGENT_DIRECTORY);
  const status: AgentDocsStatus = { state: "missing", sourceVersion: source.version, snapshotVersion: null, issues: [] };
  for (const path of [parent, destination]) {
    const stat = await optionalStat(path);
    if (!stat) return status;
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error(`Refusing unsafe documentation directory: ${path}`);
  }
  const manifestPath = join(destination, AGENT_MANIFEST);
  const manifestStat = await optionalStat(manifestPath);
  if (!manifestStat?.isFile() || manifestStat.isSymbolicLink()) {
    return { ...status, state: "unmanaged", issues: ["Missing or unsafe ownership manifest."] };
  }
  let manifest: { schema?: unknown; version?: unknown; entries?: unknown };
  try {
    const value: unknown = JSON.parse(await readFile(manifestPath, "utf8"));
    if (!value || typeof value !== "object") throw new Error("Invalid manifest");
    manifest = value;
  } catch {
    return { ...status, state: "unmanaged", issues: ["Unreadable ownership manifest."] };
  }
  if (manifest.schema !== 1 || typeof manifest.version !== "string" || !Array.isArray(manifest.entries)
    || !manifest.entries.every((entry: unknown) => entry && typeof entry === "object"
      && typeof (entry as AgentDocEntry).path === "string" && typeof (entry as AgentDocEntry).hash === "string")) {
    return { ...status, state: "unmanaged", issues: ["Unsupported or invalid ownership manifest."] };
  }
  status.snapshotVersion = manifest.version;
  const actual: AgentDocEntry[] = [];
  for (const name of await readdir(destination)) {
    if (name !== AGENT_MANIFEST) await collectAgentDocs(destination, name, actual);
  }
  if (!sameEntries(actual, manifest.entries as AgentDocEntry[])) {
    return { ...status, state: "modified", issues: ["Snapshot files were added, deleted or edited; no overwrite permitted."] };
  }
  return { ...status, state: manifest.version === source.version && sameEntries(actual, source.entries) ? "current" : "outdated" };
}

/** Stages a complete copy, rechecks ownership under a lock and rolls back on rename failure. */
async function installAgentDocs(root: string, source: AgentDocsSource) {
  const parent = join(root, ".velodom");
  const destination = join(parent, AGENT_DIRECTORY);
  const initial = await inspectAgentDocs(root, source);
  if (initial.state === "current") return;
  if (initial.state === "modified" || initial.state === "unmanaged") throw new Error("Refusing to overwrite unowned or modified documentation.");
  await mkdir(parent, { recursive: true });
  const lock = join(parent, "agent-docs.lock");
  await mkdir(lock); // Exclusive; concurrent sync fails without touching the snapshot.
  let staged: string | undefined;
  let backup: string | undefined;
  let preserveBackup = false;
  try {
    staged = await mkdtemp(join(parent, "agent-docs-stage-"));
    for (const entry of source.entries) {
      if (entry.hash === "directory") await mkdir(join(staged, entry.path), { recursive: true });
      else {
        const path = join(staged, entry.path);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, source.files.get(entry.path)!);
      }
    }
    await writeText(join(staged, AGENT_MANIFEST), `${JSON.stringify({ schema: 1, version: source.version, entries: source.entries }, null, 2)}\n`);
    const latest = await inspectAgentDocs(root, source);
    if (latest.state !== initial.state || latest.snapshotVersion !== initial.snapshotVersion) {
      throw new Error("Documentation changed during update; rerun status.");
    }
    if (latest.state === "outdated") {
      backup = await mkdtemp(join(parent, "agent-docs-backup-"));
      await rename(destination, join(backup, "previous"));
    }
    try {
      await rename(staged, destination);
      staged = undefined;
    } catch (error) {
      if (backup) {
        try { await rename(join(backup, "previous"), destination); }
        catch { preserveBackup = true; throw new Error(`Update could not be rolled back; prior snapshot preserved at ${backup}`, { cause: error }); }
      }
      throw error;
    }
  } finally {
    if (staged) await rm(staged, { recursive: true, force: true });
    if (backup && !preserveBackup) await rm(backup, { recursive: true, force: true });
    await rm(lock, { recursive: true, force: true });
  }
}

/** Writes the project readme. */
async function writeProjectReadme(plan: ScaffoldPlan) {
  const extension = plan.language === "typescript" ? "ts" : "js";
  const enabled = [
    plan.tailwind ? "Tailwind CSS" : "Plain CSS",
    plan.agentDocs ? "offline AI agent references" : null,
    plan.eslint ? "ESLint" : null,
    plan.prettier ? "Prettier" : null,
    plan.router ? "route examples" : null,
    plan.i18n ? "English/Arabic localization" : null,
    plan.lab ? "the optional local VeloDom Lab command" : null,
    plan.pwa ? "an explicit installable PWA build" : null,
    plan.testing !== "none" ? `${plan.testing} testing` : null
  ].filter(Boolean).join(", ");

  await writeText(join(plan.destination, "README.md"), `# ${plan.projectName}

Generated with VeloDom's **${plan.starter}** starter using ${plan.language}.

## Run

\`\`\`bash
${plan.packageManager} install
${formatPackageScript(plan.packageManager, "dev")}
${plan.lab ? `# Optional local inspector\n${formatPackageScript(plan.packageManager, "lab")}\n` : ""}
${plan.testing !== "none" ? `# Run the configured real test layers\nnpx vd test${plan.testing === "unit" ? " unit" : plan.testing === "e2e" ? " browser" : ""}\n` : ""}
\`\`\`

## Included

${enabled || "Only the minimum VeloDom application files."}

${createStarterJourney(plan, extension)}

## Project map

- Bootstrap: \`src/main.${extension}\`
- Pages: \`src/pages/\`
- Components: \`src/components/\` when the starter needs them
- Global styles: \`src/style.css\`

## Connect a separate backend

Copy \`.env.example\` to \`.env.local\` when needed. Set
\`VELODOM_API_PROXY_TARGET\` to your local backend origin (for example
\`http://127.0.0.1:8000\`); Vite proxies \`/api\` during development without
rewriting the path. Configure your production reverse proxy separately.
\`VITE_API_BASE_URL\` is public browser configuration; never put secrets in
\`VITE_*\`. Use \`createHttpClient({ baseUrl: import.meta.env.VITE_API_BASE_URL || "/api" })\`
from \`velodom\` in an application-owned helper. The backend must enforce
authentication, authorization, validation and CSRF. For cross-origin cookies,
configure explicit allowed origins and credentials on the backend.

VeloDom discovers pages and components from folders. Keep application logic here
and import framework capabilities only from public \`velodom/*\` entry points.

Package-local AI guidance is available after installation at
\`node_modules/velodom/AI_CONTEXT.md\`.
${plan.agentDocs ? "You also selected a local snapshot in `.velodom/agent-docs/`, indexed by\n`AGENTS.md`. Use npx vd docs agent-status and npx vd docs agent-sync after an upgrade." : "No extra documentation was copied into the project; the short `AGENTS.md`\npoints to the installed package references."}

Add an optional first-party capability later with \`npx vd add i18n\`,
\`npx vd add pwa\`, \`npx vd add tests --unit\`, or \`npx vd add lab\`. The installer refuses
conflicts and records generated-file ownership in \`.velodom/features.json\`.
When tests are configured, \`npx vd test\` delegates to the generated package
scripts; focused layers such as \`npx vd test unit\` never fake a passing result.
Run \`npx vd features\` before removing/upgrading managed features. A portable
\`npx vd preset export\` contains feature choices only and may be reviewed
before another project applies it.
Use \`npx vd inspect css\` and \`npx vd inspect assets\` for read-only build advice
about route styles, local asset usage, image dimensions, and responsive markup.
Use \`npx vd create --help\` to inspect options without creating files; presentation
flags \`--no-logo\` and \`--no-color\` also work during creation. Generated styles
include visible keyboard focus, wrapping navigation, and reduced-motion rules.
`);
}

/** Creates the starter-specific path shown before optional/advanced commands. */
function createStarterJourney(plan: ScaffoldPlan, extension: string) {
  if (plan.starter !== "minimal") {
    return `## Start editing

Open \`src/pages/home/index.html\`, keep business code inside \`src/\`, and run
\`${formatPackageScript(plan.packageManager, "build")}\` before deployment.
Use \`${formatPackageScript(plan.packageManager, "preview")}\` to inspect the production build.`;
  }

  return `## Recommended first journey

This is the shortest path for the Minimal starter. Finish it before adding
optional tooling or changing authoring modes.

1. Keep \`${formatPackageScript(plan.packageManager, "dev")}\` running and edit the heading in
   \`src/pages/home/index.html\`. Click the counter and watch interpolation update
   from \`src/pages/home/script.${extension}\` without reloading. The package's
   \`docs/QUICK_START.md\` shows how to rebuild this interaction from two files.
2. Add one conventional folder component:

   \`\`\`bash
   npx vd create component welcome-note${plan.language === "typescript" ? " --ts" : ""}
   \`\`\`

3. Render it from the home page:

   \`\`\`html
   <vd-component
     name="welcome-note"
     vd-prop-title="Ready to build"
   ></vd-component>
   \`\`\`

4. Adjust ordinary global CSS in \`src/style.css\`, then verify the production output:

   \`\`\`bash
   ${formatPackageScript(plan.packageManager, "build")}
   ${formatPackageScript(plan.packageManager, "preview")}
   \`\`\`

Pages and components may also use optional \`.vd\` files, and projects may use
TypeScript or Tailwind, but those are alternatives rather than prerequisites.`;
}

/** Prints the enabled features. */
function printEnabledFeatures(
  request: ScaffoldRequest,
  plan: ScaffoldPlan,
  gitInitialized: boolean
) {
  const features = [
    plan.agentDocs ? "Offline AI agent documentation copied" : null,
    plan.eslint ? "ESLint configured" : null,
    plan.prettier ? "Prettier configured" : null,
    plan.tailwind ? "Tailwind CSS configured" : null,
    plan.router ? "VeloDom route examples configured" : null,
    plan.i18n ? "English/Arabic localization configured" : null,
    plan.lab ? "VeloDom Lab command configured" : null,
    plan.pwa ? "VeloDom PWA build configured" : null,
    plan.testing !== "none" ? `${plan.testing} testing configured` : null,
    gitInitialized ? "Git initialized" : null
  ].filter((feature): feature is string => feature !== null);

  features.forEach(feature => request.context.stdout(`✓ ${feature}`));
}

/** Prints the next steps. */
function printNextSteps(
  request: ScaffoldRequest,
  plan: ScaffoldPlan,
  installed: boolean
) {
  const relativeDirectory = displayPath(request.context.cwd, plan.destination);
  const commandPath = quotePath(relativeDirectory);
  const steps = [
    commandPath === null
      ? "  Open the generated project folder in your terminal first."
      : `  cd ${commandPath}`,
    ...(!installed ? [`  ${plan.packageManager} install`] : []),
    `  ${formatPackageScript(plan.packageManager, "dev")}`
  ];

  request.context.stdout(`\nNext steps:\n\n${steps.join("\n")}\n\nHappy building with VeloDom ⚡`);
}

/** Performs the internal `templateDirectory()` operation. */
function templateDirectory(name: string) {
  return fileURLToPath(new URL(`../../templates/${name}/`, import.meta.url));
}

/** Performs the internal `displayPath()` operation. */
function displayPath(cwd: string, destination: string) {
  const path = relative(cwd, destination);
  return (process.platform === "win32" ? path.replaceAll("\\", "/") : path) || ".";
}

/** Performs the internal `quotePath()` operation. */
function quotePath(path: string) {
  // An explicit POSIX relative path bypasses CDPATH as well as option parsing.
  const localPath = process.platform !== "win32" || path.startsWith("-") ? `./${path}` : path;
  if (/^[a-zA-Z0-9._/-]+$/.test(localPath)) return localPath;
  if (process.platform !== "win32") {
    return "'" + localPath.replaceAll("'", "'\\''") + "'";
  }
  // CMD and PowerShell interpret different characters even inside double
  // quotes. Avoid suggesting a command where neither quoting style is portable.
  return /^[\p{L}\p{N} ._/-]+$/u.test(localPath) ? `"${localPath}"` : null;
}

/** Performs the internal `errorMessage()` operation. */
function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

/** Writes the text. */
async function writeText(file: string, source: string) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, source);
}
