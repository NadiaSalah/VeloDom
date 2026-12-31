/**
 * ----------------------------------------
 * Module: CLI Documentation Formatter
 * ----------------------------------------
 * Formats the project documentation report without filesystem access.
 * ----------------------------------------
 */

/** Stable data consumed by the Markdown formatter. */
export interface DocumentationReport {
  routes: Array<{
    path: string; name: string; source: string; components: string[];
    requests: string[]; refs: string[]; events: string[]; state: string[];
    exposes: string[]; hasSeo: boolean;
  }>;
  components: Array<{
    name: string; source: string; components: string[]; slots: string[];
    refs: string[]; events: string[]; state: string[]; exposes: string[];
  }>;
  requests: Array<{ name: string; source: string }>;
  middleware: string[];
  plugins: string[];
  seo: { pagesWithSeo: number; totalPages: number };
}

/** Format a project report as Markdown. */
export function toMarkdownDocs(docs: DocumentationReport) {
  const lines = [
    "# VeloDom Project Documentation",
    "",
    "## Routes",
    ""
  ];

  docs.routes.forEach(route => {
    lines.push(`- \`${route.path}\` — \`${route.name}\` (${route.source})`);
    pushNestedList(lines, "components", route.components);
    pushNestedList(lines, "requests", route.requests);
    pushNestedList(lines, "refs", route.refs);
    pushNestedList(lines, "events", route.events);
    pushNestedList(lines, "state", route.state);
    pushNestedList(lines, "exposes", route.exposes);
    lines.push(`  - seo: ${route.hasSeo ? "yes" : "no"}`);
  });

  lines.push("", "## Components", "");
  docs.components.forEach(component => {
    lines.push(`- \`${component.name}\` (${component.source})`);
    pushNestedList(lines, "child components", component.components);
    pushNestedList(lines, "slots", component.slots);
    pushNestedList(lines, "refs", component.refs);
    pushNestedList(lines, "events", component.events);
    pushNestedList(lines, "state", component.state);
    pushNestedList(lines, "exposes", component.exposes);
  });

  lines.push("", "## Requests", "");
  docs.requests.forEach(request => {
    lines.push(`- \`${request.name}\` (${request.source})`);
  });

  lines.push("", "## Middleware", "");
  docs.middleware.forEach(file => {
    lines.push(`- ${file}`);
  });

  lines.push("", "## Plugins", "");
  docs.plugins.forEach(file => {
    lines.push(`- ${file}`);
  });

  lines.push(
    "",
    "## SEO",
    "",
    `- pages with SEO config: ${docs.seo.pagesWithSeo}/${docs.seo.totalPages}`
  );

  return lines.join("\n");
}

/** Append a nested list only when the report contains values. */
function pushNestedList(
  lines: string[],
  label: string,
  values: string[]
) {
  if (!values.length) return;

  lines.push(`  - ${label}: ${values.map(value => `\`${value}\``).join(", ")}`);
}
