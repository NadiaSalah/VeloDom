/**
 * ----------------------------------------
 * Module: Plugin Manager
 * ----------------------------------------
 *
 * Validates plugin contracts, installs plugins in registration order, and
 * destroys their cleanup hooks in reverse order.
 * ----------------------------------------
 */

import { VD_PLUGIN } from "./constants.ts";
import { runCleanupCallbacks } from "./lifecycle.ts";
import type {
  PluginCapability,
  PluginConformanceOptions,
  PluginConformanceReport,
  PluginContext,
  PluginManifest,
  PluginManifestDiagnostic,
  VeloDomPlugin
} from "./types.ts";

const codes = VD_PLUGIN.CODES;

type PluginCallback<TContext> = (
  context: TContext
) => unknown | Promise<unknown>;

interface NormalizedPlugin<TContext> {
  setup: PluginCallback<TContext>;
  cleanup: PluginCallback<TContext> | null;
}

interface ParsedVersion {
  major: number;
  minor: number;
  patch: number;
}

/** Creates an idempotent manager for application plugin setup and cleanup. */
export function createPluginManager(
  plugins: VeloDomPlugin[] = [],
  getContext: () => PluginContext = () => ({} as PluginContext)
) {
  if (!Array.isArray(plugins)) {
    throw new TypeError("VeloDom plugins must be an array");
  }

  assertPluginConformance(plugins, { target: "browser" });
  const records = plugins.map(normalizePlugin);
  const cleanups: PluginCallback<PluginContext>[] = [];
  let installed = false;
  let pending: Promise<void> | undefined;
  let teardown: Promise<void> | undefined;

  /** Releases captured plugin callbacks, aggregating any setup or cleanup failure. */
  function dispose(errors?: unknown[]) {
    return runCleanupCallbacks(cleanups.splice(0).reverse().map(
      cleanup => () => cleanup(getContext())
    ), "Plugin lifecycle failed", false, errors);
  }

  return {
    async setup() {
      if (installed) return pending;
      if (pending || teardown) throw new Error("Previous plugin lifecycle is still pending");

      installed = true;
      return pending = (async () => {
        try {
          for (const record of records) {
            const result = await record.setup(getContext());
            const cleanup = typeof result === "function"
              ? result as PluginCallback<PluginContext> : record.cleanup;
            if (!installed) {
              await cleanup?.(getContext());
              return;
            }
            if (cleanup) cleanups.push(cleanup);
          }
        } catch (error) {
          if (installed) {
            installed = false;
            await dispose([error]);
          }
          throw error;
        }
      })().finally(() => { pending = undefined; });
    },

    async destroy() {
      if (!installed) return teardown;

      installed = false;
      // Claim teardown before invoking synchronous user cleanup callbacks.
      teardown = Promise.resolve();
      return teardown = dispose().finally(() => { teardown = undefined; });
    }
  };
}

/**
 * Checks a plugin's public shape without installing it in an application.
 *
 * Plugin authors can call this from their own conformance fixtures to catch a
 * malformed setup/cleanup contract before publishing an optional integration.
 */
export function assertPluginConformance(
  plugin: VeloDomPlugin | readonly VeloDomPlugin[],
  options: PluginConformanceOptions = {}
): void {
  const report = inspectPluginConformance(plugin, options);
  const problem = report.diagnostics.find(item => item.severity === "error");

  if (problem) {
    throw new TypeError(`[${problem.code}] ${problem.message}`);
  }
}

/**
 * Inspects plugin shapes, manifests, compatibility, and conflicts without
 * calling setup or cleanup. Legacy manifest-free plugins remain supported.
 */
export function inspectPluginConformance(
  plugin: VeloDomPlugin | readonly VeloDomPlugin[],
  options: PluginConformanceOptions = {}
): PluginConformanceReport {
  const diagnostics: PluginManifestDiagnostic[] = [];
  const manifests: PluginManifest[] = [];
  const report = (code: string, message: string, plugin?: string) => diagnostics.push(createDiagnostic(code, message, plugin));
  const plugins = Array.isArray(plugin) ? plugin : [plugin];
  const frameworkVersion = options.frameworkVersion || VD_PLUGIN.FRAMEWORK_VERSION;

  if (!parseVersion(frameworkVersion)) {
    report(
      codes.COMPATIBILITY,
      `Invalid VeloDom version ${JSON.stringify(frameworkVersion)}.`
    );
  }
  if (
    options.target !== undefined
    && !isPluginCapability(options.target)
  ) {
    report(
      codes.CAPABILITY,
      `Unsupported plugin target ${JSON.stringify(options.target)}.`
    );
  }

  plugins.forEach((candidate, index) => {
    if (!hasPluginShape(candidate)) {
      report(
        codes.SHAPE,
        `Plugin ${index} must be a function or object with setup().`
      );
      return;
    }
    if (typeof candidate === "function" || candidate.manifest === undefined) {
      return;
    }

    const manifest = inspectManifest(candidate.manifest, diagnostics);

    if (!manifest) return;
    manifests.push(manifest);
    const compatibility = satisfiesVersion(frameworkVersion, manifest.velodom);

    if (!compatibility) {
      report(codes.COMPATIBILITY, compatibility === null
        ? `${manifest.name} has invalid VeloDom range ${JSON.stringify(manifest.velodom)}.`
        : `${manifest.name} requires VeloDom ${manifest.velodom}; found ${frameworkVersion}.`,
      manifest.name);
    }
    if (options.target && !manifest.capabilities.includes(options.target)) {
      report(
        codes.CAPABILITY,
        `${manifest.name} does not declare ${options.target}.`,
        manifest.name
      );
    }
  });

  inspectManifestRelationships(manifests, diagnostics);

  return {
    compatible: diagnostics.length === 0,
    diagnostics,
    manifests
  };
}

/** Normalizes the plugin. */
function normalizePlugin(plugin: VeloDomPlugin): NormalizedPlugin<PluginContext> {
  if (typeof plugin === "function") {
    return { setup: context => plugin(context), cleanup: null };
  }
  // Static conformance already validated setup; capture callbacks once.
  const { setup, cleanup } = plugin;
  return {
    setup: context => Reflect.apply(setup, plugin, [context]),
    cleanup: typeof cleanup === "function"
      ? context => Reflect.apply(cleanup, plugin, [context])
      : null
  };
}

/** Checks the executable shape without invoking application code. */
function hasPluginShape(plugin: unknown): plugin is VeloDomPlugin {
  return typeof plugin === "function" || Boolean(
    plugin
    && typeof plugin === "object"
    && "setup" in plugin
    && typeof plugin.setup === "function"
  );
}

/** Validates and copies a manifest so callers never receive mutable input. */
function inspectManifest(
  value: unknown,
  diagnostics: PluginManifestDiagnostic[]
): PluginManifest | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    diagnostics.push(createDiagnostic(
      codes.MANIFEST,
      "Plugin manifest must be an object."
    ));
    return null;
  }

  const candidate = value as Partial<PluginManifest>;
  const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
  const name = text(candidate.name);
  const version = text(candidate.version);
  const velodom = text(candidate.velodom);
  const capabilities = Array.isArray(candidate.capabilities)
    ? [...candidate.capabilities]
    : [];
  const conflicts = candidate.conflicts === undefined
    ? []
    : Array.isArray(candidate.conflicts)
      ? [...candidate.conflicts]
      : null;
  const count = diagnostics.length;
  const invalid = (code: string, message: string) => diagnostics.push(createDiagnostic(code, message, name));
  if (!isPluginName(name)) {
    invalid(codes.MANIFEST, "Plugin name must be lowercase and package-style.");
  }
  if (!parseVersion(version)) {
    invalid(codes.MANIFEST, `${name || "Plugin"} needs an exact semantic version.`);
  }
  if (!velodom) {
    invalid(codes.COMPATIBILITY, `${name || "Plugin"} needs a VeloDom range.`);
  }
  if (
    capabilities.length === 0
    || capabilities.some(item => !isPluginCapability(item))
    || new Set(capabilities).size !== capabilities.length
  ) {
    invalid(codes.CAPABILITY, `${name || "Plugin"} needs unique browser, build, or node capabilities.`);
  }
  if (
    conflicts === null
    || conflicts.some(item => !isPluginName(item) || item === name)
    || new Set(conflicts).size !== conflicts.length
  ) {
    invalid(codes.CONFLICT, `${name || "Plugin"} has invalid conflicts.`);
  }

  return count === diagnostics.length && conflicts
    ? {
      name,
      version,
      velodom,
      capabilities: capabilities as PluginCapability[],
      ...(conflicts.length ? { conflicts } : {})
    }
    : null;
}

/** Reports duplicate names and declared pair conflicts deterministically. */
function inspectManifestRelationships(
  manifests: readonly PluginManifest[],
  diagnostics: PluginManifestDiagnostic[]
) {
  const names = new Set<string>();
  const report = (code: string, message: string, name: string) => diagnostics.push(createDiagnostic(code, message, name));

  manifests.forEach(manifest => {
    if (names.has(manifest.name)) {
      report(
        codes.DUPLICATE,
        `${manifest.name} is duplicated.`,
        manifest.name
      );
    }
    names.add(manifest.name);
  });

  const reportedPairs = new Set<string>();

  manifests.forEach(manifest => {
    manifest.conflicts?.forEach(conflict => {
      if (!names.has(conflict)) return;
      const pair = [manifest.name, conflict].sort().join(":");

      if (reportedPairs.has(pair)) return;
      reportedPairs.add(pair);
      report(
        codes.CONFLICT,
        `${manifest.name} conflicts with ${conflict}.`,
        manifest.name
      );
    });
  });
}

/** Creates one stable, machine-readable conformance finding. */
function createDiagnostic(
  code: string,
  message: string,
  plugin?: string
): PluginManifestDiagnostic {
  return {
    code,
    message,
    ...(plugin ? { plugin } : {}),
    severity: "error"
  };
}

/** Accepts npm-style unscoped or scoped lowercase names without URLs. */
function isPluginName(value: unknown): value is string {
  return typeof value === "string"
    && /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(value);
}

/** Restricts capabilities to surfaces VeloDom can verify independently. */
function isPluginCapability(value: unknown): value is PluginCapability {
  return typeof value === "string"
    && VD_PLUGIN.CAPABILITIES.includes(value as PluginCapability);
}

/** Parses stable semantic versions; prerelease/build labels do not affect bounds. */
function parseVersion(value: string): ParsedVersion | null {
  const match = String(value).match(
    /^(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
  );

  return match
    ? {
      major: Number(match[1]),
      minor: Number(match[2]),
      patch: Number(match[3])
    }
    : null;
}

/** Evaluates a deliberately small, documented semantic-version range subset. */
function satisfiesVersion(version: string, range: string): boolean | null {
  const current = parseVersion(version);
  const normalized = String(range).trim();

  if (!current) return null;
  if (normalized === "*") return true;
  const exact = parseVersion(normalized);

  if (exact) return compareVersion(current, exact) === 0;
  const wildcard = normalized.match(/^(\d+)\.(?:x|\*)$/i);

  if (wildcard?.[1]) return current.major === Number(wildcard[1]);
  if (normalized.startsWith("^") || normalized.startsWith("~")) {
    const operator = normalized[0];
    const lower = parseVersion(normalized.slice(1));

    if (!lower) return null;
    const upper = operator === "~"
      ? { major: lower.major, minor: lower.minor + 1, patch: 0 }
      : getCaretUpperBound(lower);

    return compareVersion(current, lower) >= 0
      && compareVersion(current, upper) < 0;
  }

  const comparators = normalized.split(/\s+/).filter(Boolean);

  if (comparators.length === 0) return null;
  const results = comparators.map(token => {
    const match = token.match(/^(>=|<=|>|<|=)(.+)$/);
    const expected = match?.[2] ? parseVersion(match[2]) : null;

    if (!match?.[1] || !expected) return null;
    const comparison = compareVersion(current, expected);

    if (match[1] === ">=") return comparison >= 0;
    if (match[1] === "<=") return comparison <= 0;
    if (match[1] === ">") return comparison > 0;
    if (match[1] === "<") return comparison < 0;
    return comparison === 0;
  });

  return results.includes(null) ? null : results.every(Boolean);
}

/** Applies standard caret upper bounds for stable pre-1.0 compatibility. */
function getCaretUpperBound(version: ParsedVersion): ParsedVersion {
  if (version.major > 0) {
    return { major: version.major + 1, minor: 0, patch: 0 };
  }
  if (version.minor > 0) {
    return { major: 0, minor: version.minor + 1, patch: 0 };
  }
  return { major: 0, minor: 0, patch: version.patch + 1 };
}

/** Compares numeric semantic-version cores. */
function compareVersion(left: ParsedVersion, right: ParsedVersion) {
  return left.major - right.major
    || left.minor - right.minor
    || left.patch - right.patch;
}
