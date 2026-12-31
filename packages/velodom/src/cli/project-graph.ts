/**
 * Module: VeloDom CLI project graph helpers
 * Keep graph serialization independent of filesystem inspection so the CLI
 * can share a single representation for JSON and Mermaid output.
 */

/** Internal representation of the project relationship report. */
export interface ProjectGraph {
  edges: Array<{ from: string; label: string; to: string }>;
  nodes: Array<{ id: string; label: string; type: string }>;
}

/** Add a node once, retaining its first observed label. */
export function addGraphNode(
  nodes: Map<string, ProjectGraph["nodes"][number]>,
  id: string,
  label: string | undefined,
  type: string
) {
  if (!nodes.has(id)) nodes.set(id, { id, label: label || id, type });
}

/** Return unique edges in the stable order used by CLI reports. */
export function dedupeGraphEdges(edges: ProjectGraph["edges"]) {
  const seen = new Set<string>();

  return edges.filter(edge => {
    const key = `${edge.from}\0${edge.label}\0${edge.to}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((left, right) => (
    `${left.from}:${left.label}:${left.to}`
      .localeCompare(`${right.from}:${right.label}:${right.to}`)
  ));
}

/** Render a project graph as Mermaid without requiring a diagram dependency. */
export function toMermaidGraph(graph: ProjectGraph) {
  const lines = ["flowchart TD"];

  graph.nodes.forEach(node => {
    lines.push(`  ${toMermaidId(node.id)}["${escapeMermaidLabel(node.label)}"]`);
  });
  graph.edges.forEach(edge => {
    lines.push(
      `  ${toMermaidId(edge.from)} -->|"${escapeMermaidLabel(edge.label)}"| ${toMermaidId(edge.to)}`
    );
  });

  return lines.join("\n");
}

/** Convert graph identifiers to Mermaid-safe identifiers. */
function toMermaidId(value: string) {
  return value.replace(/[^A-Za-z0-9_]/g, "_");
}

/** Keep quoted labels valid in Mermaid output. */
function escapeMermaidLabel(value: string) {
  return value.replaceAll('"', "&quot;");
}
