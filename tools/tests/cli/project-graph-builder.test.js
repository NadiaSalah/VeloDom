import assert from "node:assert/strict";
import test from "node:test";
import { buildProjectGraph } from "../../../packages/velodom/src/cli/project-graph-builder.ts";

test("graph builder preserves ownership and middleware edges without filesystem access", () => {
  const page = { name: "home", route: "/", source: "src/pages/home/index.html" };
  const index = {
    pages: [page], components: [], layouts: [], apis: [], css: [], plugins: [], tests: [],
    requestRoutes: ["products.list"], middleware: ["auth"],
    templates: [{
      module: page,
      analysisHtml: '<vd-component name="post-card"></vd-component><button vd-on:click="save()"></button>',
      script: "export const state = { count: 0 };"
    }]
  };
  const graph = buildProjectGraph(index, [{ route: "products.list", middleware: "auth" }]);
  assert.ok(graph.edges.some(edge => edge.from === "page:home" && edge.to === "component:post-card"));
  assert.ok(graph.edges.some(edge => edge.from === "page:home" && edge.to === "state:home:count"));
  assert.ok(graph.edges.some(edge => edge.from === "request:products.list" && edge.to === "middleware:auth"));
  assert.ok(graph.edges.some(edge => edge.label === "calls" && edge.to === "state:home:save"));
  assert.deepEqual(graph.nodes.map(node => node.id), graph.nodes.map(node => node.id).sort((a, b) => a.localeCompare(b)));
});
