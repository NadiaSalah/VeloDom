/**
 * ----------------------------------------
 * Module: CLI Project Analyzer
 * ----------------------------------------
 *
 * Provides filesystem discovery and route-convention helpers shared by the
 * static CLI commands. This module never imports browser runtime code.
 * ----------------------------------------
 */

import {
  chmod, lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rm, rmdir, writeFile
} from "node:fs/promises";
import {
  dirname,
  extname,
  join,
  relative, resolve, isAbsolute, sep
} from "node:path";
import type { DiscoveredModule } from "./types.ts";
import { VD_RESOURCE_ADAPTER } from "../constants.ts";

/** One discovered page config and its source text. */
export interface PageConfigSource {
  file: string;
  source: string;
}

/** Discovers folder and optional single-file resources under one app folder. */
export async function discoverModules(
  root: string,
  directory: string,
  includeRoutes: boolean
): Promise<DiscoveredModule[]> {
  const folderFiles = await discoverFiles(root, directory, [".html"]);
  const singleFiles = await discoverFiles(root, directory, [".vd"]);
  const folderModules = await Promise.all(folderFiles
    .filter(file => file.endsWith("/index.html"))
    .map(async file => {
      const name = normalizeModuleName(dirname(file).slice(directory.length + 1));

      return {
        kind: "folder" as const,
        name,
        route: includeRoutes
          ? await readRouteOverride(root, dirname(file), name)
          : undefined,
        source: file
      };
    }));
  const singleModules = await Promise.all(singleFiles.map(async file => {
    const name = normalizeModuleName(
      file.slice(directory.length + 1, -extname(file).length)
    );

    return {
      kind: "single-file" as const,
      name,
      route: includeRoutes
        ? await readSingleFileRouteOverride(root, file, name)
        : undefined,
      source: file
    };
  }));

  return [
    ...folderModules,
    ...singleModules
  ].sort((left, right) => left.name.localeCompare(right.name));
}

/** Recursively discovers files with selected extensions under a project path. */
export async function discoverFiles(
  root: string,
  directory: string,
  extensions: string[]
): Promise<string[]> {
  const absolute = join(root, directory);
  const files = await collectFiles(absolute, extensions);

  return files.map(file => toPosix(relative(root, file))).sort();
}

/** Reads optional project text and returns an empty string when absent. */
export async function readOptionalText(file: string): Promise<string> {
  try {
    return await readFile(file, "utf8");
  } catch {
    return "";
  }
}

/** Returns ordered config paths for one page folder. */
export function pageConfigPaths(folder: string): string[] {
  return VD_RESOURCE_ADAPTER.FILES.CONFIG_VARIANTS.map(
    filename => `${folder}/${filename}`
  );
}

/** Reads the highest-priority JavaScript or TypeScript page config. */
export async function readPageConfigSource(
  root: string,
  folder: string
): Promise<PageConfigSource | undefined> {
  for (const file of pageConfigPaths(folder)) {
    const source = await readOptionalText(join(root, file));

    if (source) {
      return {
        file,
        source
      };
    }
  }

  return undefined;
}

/** Extracts a statically declared page path from config source. */
export function readStaticPath(source: string): string {
  return source.match(/\bpath\s*:\s*["']([^"']+)["']/)?.[1] || "";
}

/** Derives a route path from a conventional page resource name. */
export function toRoutePath(name: string): string {
  const route = name === "home"
    ? "/"
    : `/${name}`;

  return route.replace(/\[([^\]]+)\]/g, ":$1");
}

/** Normalizes folder separators and empty resource names. */
export function normalizeModuleName(name: string): string {
  return toPosix(name).replace(/^\/+|\/+$/g, "") || "index";
}

/** Normalizes filesystem paths for deterministic CLI output. */
export function toPosix(value: string): string {
  return value.replaceAll("\\", "/");
}

/** Reads the route override. */
async function readRouteOverride(
  root: string,
  folder: string,
  name: string
) {
  const config = await readPageConfigSource(root, folder);

  return readStaticPath(config?.source || "") || toRoutePath(name);
}

/** Reads the single file route override. */
async function readSingleFileRouteOverride(
  root: string,
  file: string,
  name: string
) {
  const source = await readOptionalText(join(root, file));
  const config = source.match(/<config\b[^>]*>([\s\S]*?)<\/config>/i)?.[1]
    || "";

  return readStaticPath(config) || toRoutePath(name);
}

/** Collects the files. */
async function collectFiles(
  directory: string,
  extensions: string[]
): Promise<string[]> {
  try {
    const entries = await readdir(directory, {
      withFileTypes: true
    });
    const nested = await Promise.all(entries.map(entry => {
      const absolute = join(directory, entry.name);

      if (entry.isDirectory()) {
        return collectFiles(absolute, extensions);
      }

      return entry.isFile() && extensions.includes(extname(entry.name))
        ? [absolute]
        : [];
    }));

    return nested.flat();
  } catch {
    return [];
  }
}


/** Checks existing filesystem ancestors, never following links below the chosen root. */
export async function assertProjectPath(root: string, file: string) {
  const base = resolve(root);
  const target = resolve(file);
  const fromRoot = relative(base, target);
  if (!fromRoot || fromRoot === ".." || fromRoot.startsWith(".." + sep) || isAbsolute(fromRoot)) {
    throw new Error(`Path must stay inside the project root: ${file}`);
  }
  const parts = fromRoot.split(sep);
  let current = base;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const stat = await lstat(current).catch(error => {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    });
    if (!stat) return null;
    if (stat.isSymbolicLink() || (index < parts.length - 1 ? !stat.isDirectory() : !stat.isDirectory() && !stat.isFile())) {
      throw new Error(`Refusing unsafe project path: ${current}`);
    }
    if (index === parts.length - 1) return stat;
  }
  return null;
}

interface ProjectWrite {
  file: string;
  source: string;
  before?: string;
}

/** Preflight all writes; rollback only files this operation actually changed. */
export async function writeProjectFiles(root: string, plan: ProjectWrite[]) {
  const paths = new Set<string>();
  const completed: ProjectWrite[] = [];
  const createdIdentity = new Map<ProjectWrite, { dev: number; ino: number }>();
  const written = new Set<ProjectWrite>();
  const directories: string[] = [];
  /** Rechecks ownership and expected bytes immediately before a write. */
  async function check(item: ProjectWrite) {
    const stat = await assertProjectPath(root, item.file);
    if (item.before === undefined) {
      if (stat) throw new Error(`Refusing to overwrite existing user file ${relative(root, item.file)}.`);
    } else if (!stat?.isFile() || await readFile(item.file, "utf8") !== item.before) {
      throw new Error(`Project file changed before write: ${item.file}`);
    }
    return stat;
  }
  /** Creates and records only missing parent directories. */
  async function ensureParent(file: string) {
    const parent = dirname(file);
    if (resolve(parent) === resolve(root)) return;
    const stat = await assertProjectPath(root, parent);
    if (stat?.isDirectory()) return;
    if (stat) throw new Error(`Not a directory: ${parent}`);
    await ensureParent(parent);
    try {
      await mkdir(parent);
      directories.push(parent);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (!(await assertProjectPath(root, parent))?.isDirectory()) throw error;
    }
  }
  /** Replaces a verified file atomically while preserving its permission bits. */
  async function replace(item: ProjectWrite, mode: number, committed?: () => void) {
    const stage = await mkdtemp(join(dirname(item.file), ".vd-write-"));
    try {
      const staged = join(stage, "file");
      await writeFile(staged, item.source, { mode });
      await chmod(staged, mode & 0o7777);
      await check(item);
      await rename(staged, item.file);
      committed?.();
    } finally {
      await rm(stage, { recursive: true, force: true });
    }
  }
  for (const item of plan) {
    const path = resolve(item.file);
    if (paths.has(path)) throw new Error(`Duplicate project write: ${path}`);
    paths.add(path);
    await check(item);
  }
  try {
    for (const item of plan) {
      await ensureParent(item.file);
      const stat = await check(item);
      if (item.before === undefined) {
        const handle = await open(item.file, "wx");
        completed.push(item);
        try {
          createdIdentity.set(item, await handle.stat());
          await handle.writeFile(item.source);
          written.add(item);
        } finally {
          await handle.close();
        }
      } else {
        await replace(item, stat!.mode, () => completed.push(item));
      }
    }
  } catch (error) {
    const failures: unknown[] = [];
    for (const item of completed.reverse()) {
      try {
        const stat = await assertProjectPath(root, item.file);
        if (!stat?.isFile()) throw new Error(`Cannot safely roll back ${item.file}`, { cause: error });
        if (item.before === undefined) {
          // Do not remove a replaced file or a completed file edited by another owner.
          const identity = createdIdentity.get(item);
          if (!identity || stat.dev !== identity.dev || stat.ino !== identity.ino
            || (written.has(item) && await readFile(item.file, "utf8") !== item.source)) {
            throw new Error(`Cannot safely roll back changed file ${item.file}`, { cause: error });
          }
          await rm(item.file);
        } else {
          await replace({ ...item, source: item.before, before: item.source }, stat.mode);
        }
      } catch (failure) {
        failures.push(failure);
      }
    }
    for (const directory of directories.reverse()) {
      try { await rmdir(directory); }
      catch (failure) {
        if (!["ENOENT", "ENOTEMPTY"].includes((failure as NodeJS.ErrnoException).code || "")) failures.push(failure);
      }
    }
    if (failures.length) throw new AggregateError([error, ...failures], `Project write failed and rollback was incomplete: ${String(error)}`, { cause: error });
    throw error;
  }
}
