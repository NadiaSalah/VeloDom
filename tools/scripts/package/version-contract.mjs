/** Audits local release identity without making registry requests or changing versions. */

/** Returns actionable drift errors for the framework and its local consumers. */
export function auditVersionContract({ version, manifests, lock, runtimeVersion, references = [] }) {
  const errors = [];
  if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(version || "")) {
    return ["packages/velodom/package.json: invalid release version"];
  }
  if (lock.version !== version) errors.push("package-lock.json: root version differs");
  if (runtimeVersion !== version) errors.push("VD_PLUGIN.FRAMEWORK_VERSION differs from the package");
  for (const [path, manifest] of Object.entries(manifests)) {
    const label = `${path || "."}/package.json`;
    if (manifest.version !== version) errors.push(`${label}: version differs from ${version}`);
    const locked = lock.packages?.[path];
    if (locked?.version !== manifest.version) errors.push(`${label}: lockfile version differs`);
    const dependency = manifest.dependencies?.velodom;
    if (dependency && ![version, `^${version}`].includes(dependency)) {
      errors.push(`${label}: stale velodom dependency ${dependency}`);
    }
    if (dependency !== locked?.dependencies?.velodom) errors.push(`${label}: lockfile dependency differs`);
  }
  for (const { path, value } of references) {
    if (value !== version) errors.push(`${path}: stale version reference ${value}; expected ${version}`);
  }
  return errors;
}
