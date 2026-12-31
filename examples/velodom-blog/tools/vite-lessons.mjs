/**
 * ----------------------------------------
 * Module: Vite Educational Lessons
 * ----------------------------------------
 * Compiles trusted package Markdown into the site's normal VeloDom templates.
 * Only this example owns the integration; no Markdown runtime is shipped.
 * ----------------------------------------
 */
import { resolve, relative } from "node:path";
import { normalizePath } from "vite";
import { createTemplateModule } from "velodom/vite-plugin";
import { lessonRoot, readLessons, renderLessonPage } from "./lesson-source.mjs";

/** Connects lesson sources to Vite's existing VeloDom compilation pipeline. */
export function viteLessons() {
  const pagesRoot = resolve(import.meta.dirname, "../src/pages");
  let mode = "development";
  const shells = new Map(["features", "reference"].map(page => [
    resolve(pagesRoot, page, "index.html"), page
  ]));
  return {
    name: "velodom-educational-lessons",
    enforce: "pre",
    configResolved(config) {
      mode = config.command === "build" ? "production" : "development";
    },
    transform(code, id) {
      // Tailwind must scan the resolved package even in a standalone install.
      if (resolve(id.split("?")[0]) !== resolve(pagesRoot, "../style.css")) return null;
      return `${code}\n@source ${JSON.stringify(lessonRoot.replaceAll("\\", "/"))};\n`;
    },
    configureServer(server) {
      server.watcher.add(lessonRoot);
      const refresh = file => {
        const path = relative(lessonRoot, file);
        if (path.startsWith("..") || !path.endsWith(".md")) return;
        invalidateLessons(server);
      };
      server.watcher.on("add", refresh).on("unlink", refresh);
      server.httpServer?.once("close", () => {
        server.watcher.off("add", refresh).off("unlink", refresh);
      });
    },
    async load(id) {
      const [file, query] = id.split("?");
      const page = shells.get(resolve(file));
      if (!page || !new URLSearchParams(query).has("raw")) return null;
      const lessons = await readLessons();
      for (const items of Object.values(lessons)) {
        for (const item of items) this.addWatchFile(resolve(lessonRoot, item.page, item.file));
      }
      const html = await renderLessonPage(page, lessons);
      const compiled = createTemplateModule(html, { filename: file, mode });
      const error = compiled.result.diagnostics.find(item => item.severity === "error");
      if (error) this.error(`[${error.code}] ${error.message}`);
      return compiled.code;
    },
    handleHotUpdate(context) {
      const path = relative(lessonRoot, context.file);
      if (path.startsWith("..") || !path.endsWith(".md")) return;
      // The raw template is a derived module, not the changed Markdown file.
      invalidateLessons(context.server);
      return [];
    }
  };

  function invalidateLessons(server) {
    for (const file of shells.keys()) {
      for (const module of server.moduleGraph.getModulesByFile(normalizePath(file)) || []) {
        server.moduleGraph.invalidateModule(module);
      }
    }
    server.ws.send({ type: "full-reload" });
  }
}
