import assert from "node:assert/strict";
import test from "node:test";
import {
  addGraphNode,
  dedupeGraphEdges,
  toMermaidGraph
} from "../../../packages/velodom/src/cli/project-graph.ts";
import { escapeRegExp } from "../../../packages/velodom/src/shared/regexp.ts";

test("graph helpers preserve labels, unique edges and Mermaid escaping", () => {
  const nodes = new Map();
  addGraphNode(nodes, "page:home", 'Home "page"', "page");
  addGraphNode(nodes, "page:home", "replacement", "page");
  const edge = { from: "page:home", label: 'uses "card"', to: "component:card" };
  const edges = dedupeGraphEdges([edge, edge]);
  assert.equal(nodes.get("page:home").label, 'Home "page"');
  assert.deepEqual(edges, [edge]);
  assert.match(toMermaidGraph({ nodes: [...nodes.values()], edges }), /Home &quot;page&quot;/);
});

test("shared regex escaping matches literal names", () => {
  const name = "card[0].title+";
  const pattern = new RegExp(`^${escapeRegExp(name)}$`);
  assert.ok(pattern.test(name));
  assert.ok(!pattern.test("card0Xtitle"));
});
