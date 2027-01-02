/**
 * ----------------------------------------
 * Module: Project Creation Pipeline
 * ----------------------------------------
 *
 * Copies one starter, composes optional feature installers, generates package
 * metadata, and optionally runs Git, dependency installation, and Vite.
 * ----------------------------------------
 */

import { spawn } from "node:child_process";
import {
  cp,
  mkdir,
  readdir,
  readFile,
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

/** Copies installed package references, never app source or credentials. */
async function copyAgentDocumentation(plan: ScaffoldPlan, version: string) {
  const packageRoot = fileURLToPath(new URL("../../", import.meta.url));
  const destination = join(plan.destination, ".velodom", "agent-docs");
  await mkdir(destination, { recursive: true });
  await cp(join(packageRoot, "AI_CONTEXT.md"), join(destination, "AI_CONTEXT.md"));
  await cp(join(packageRoot, "docs"), join(destination, "docs"), { recursive: true });
  await writeText(join(destination, "VERSION"), `${version}\n`);

  const agentsFile = join(plan.destination, "AGENTS.md");
  const agents = await readFile(agentsFile, "utf8");
  await writeText(agentsFile, agents.replaceAll("node_modules/velodom/", ".velodom/agent-docs/")
    + "\nThe offline reference is a snapshot. Compare `.velodom/agent-docs/VERSION` with the installed\n"
    + "VeloDom version; if different, prefer the current package-local documentation\n"
    + "in `node_modules/velodom`.\n");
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
${plan.agentDocs ? "You also selected a local snapshot in `.velodom/agent-docs/`, indexed by\n`AGENTS.md`. Check its VERSION before relying on it after a dependency upgrade." : "No extra documentation was copied into the project; the short `AGENTS.md`\npoints to the installed package references."}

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
  const steps = [
    `  cd ${quotePath(relativeDirectory)}`,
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
  return relative(cwd, destination).replaceAll("\\", "/") || ".";
}

/** Performs the internal `quotePath()` operation. */
function quotePath(path: string) {
  return /\s/.test(path) ? JSON.stringify(path) : path;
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
