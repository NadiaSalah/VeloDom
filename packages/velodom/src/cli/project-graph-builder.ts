/**
 * ----------------------------------------
 * Module: CLI Project Graph Builder
 * ----------------------------------------
 * Builds relationships from indexed project facts without performing I/O.
 * ----------------------------------------
 */

import { findIndexedTemplate, type ProjectSourceIndex } from "./project-index.ts";
import { addGraphNode, dedupeGraphEdges, type ProjectGraph } from "./project-graph.ts";
import {
  findComponentReferences, findEventBindings, findExposeNames,
  findRefReferences, findRequestReferences, findStateAssignments
} from "./source-analysis.ts";

/** Build the stable CLI graph from one indexed snapshot. */
export function buildProjectGraph(
  inspection: ProjectSourceIndex & { requestRoutes: string[]; middleware: string[] },
  middlewareEdges: Array<{ route: string; middleware: string }>
): ProjectGraph {
  const nodes = new Map<string, ProjectGraph["nodes"][number]>();
  const edges: ProjectGraph["edges"] = [];
  const templates = [
    ...inspection.pages.map(page => ({
      ...page,
      ownerType: "page"
    })),
    ...inspection.components.map(component => ({
      ...component,
      ownerType: "component"
    })),
    ...inspection.layouts.map(layout => ({
      ...layout,
      ownerType: "layout"
    }))
  ];

  inspection.pages.forEach(page => {
    addGraphNode(nodes, `page:${page.name}`, page.name, "page");
    addGraphNode(nodes, `route:${page.route}`, page.route || page.name, "route");
    edges.push({
      from: `page:${page.name}`,
      label: "route",
      to: `route:${page.route}`
    });
  });

  inspection.components.forEach(component => {
    addGraphNode(nodes, `component:${component.name}`, component.name, "component");
  });
  inspection.layouts.forEach(layout => {
    addGraphNode(nodes, `layout:${layout.name}`, layout.name, "layout");
  });
  inspection.requestRoutes.forEach(route => {
    addGraphNode(nodes, `request:${route}`, route, "request");
  });
  inspection.middleware.forEach(file => {
    addGraphNode(nodes, `middleware:${file}`, file, "middleware");
  });

  templates.forEach(template => {
    const ownerId = `${template.ownerType}:${template.name}`;
    const indexed = findIndexedTemplate(inspection, template.source);
    const source = indexed?.analysisHtml || "";
    const script = indexed?.script || "";

    findComponentReferences(source).forEach(component => {
      addGraphNode(nodes, `component:${component}`, component, "component");
      edges.push({
        from: ownerId,
        label: "uses component",
        to: `component:${component}`
      });
    });

    findRequestReferences(source).forEach(request => {
      addGraphNode(nodes, `request:${request}`, request, "request");
      edges.push({
        from: ownerId,
        label: "requests",
        to: `request:${request}`
      });
    });

    findRefReferences(source).forEach(ref => {
      addGraphNode(nodes, `ref:${template.name}:${ref}`, ref, "ref");
      edges.push({
        from: ownerId,
        label: "declares ref",
        to: `ref:${template.name}:${ref}`
      });
    });

    findEventBindings(source).forEach(binding => {
      const eventId = `event:${template.name}:${binding.event}:${binding.expression}`;

      addGraphNode(nodes, eventId, `${binding.event}: ${binding.expression}`, "event");
      edges.push({
        from: ownerId,
        label: "handles event",
        to: eventId
      });

      if (!binding.handler) return;

      addGraphNode(
        nodes,
        `state:${template.name}:${binding.handler}`,
        binding.handler,
        "state"
      );
      edges.push({
        from: eventId,
        label: "calls",
        to: `state:${template.name}:${binding.handler}`
      });
    });

    findStateAssignments(script).forEach(state => {
      addGraphNode(nodes, `state:${template.name}:${state}`, state, "state");
      edges.push({
        from: ownerId,
        label: "owns state",
        to: `state:${template.name}:${state}`
      });
    });

    findExposeNames(script).forEach(name => {
      addGraphNode(nodes, `expose:${template.name}:${name}`, name, "expose");
      edges.push({
        from: ownerId,
        label: "exposes",
        to: `expose:${template.name}:${name}`
      });
    });
  });


  middlewareEdges.forEach(edge => {
    addGraphNode(nodes, `request:${edge.route}`, edge.route, "request");
    addGraphNode(nodes, `middleware:${edge.middleware}`, edge.middleware, "middleware");
    edges.push({
      from: `request:${edge.route}`,
      label: "middleware",
      to: `middleware:${edge.middleware}`
    });
  });

  return {
    edges: dedupeGraphEdges(edges),
    nodes: [...nodes.values()].sort((left, right) => (
      left.id.localeCompare(right.id)
    ))
  };
}
