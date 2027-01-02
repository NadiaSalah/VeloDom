import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { velodom } from "../../../packages/velodom/src/vite-plugin/index.ts";

test("Vite Lab integration injects only in development and serves compact metadata", async () => {
  const root = await mkdtemp(join(tmpdir(), "velodom-lab-vite-"));
  const page = join(root, "src", "pages", "home", "index.html");
  const { mkdir } = await import("node:fs/promises");

  await mkdir(join(root, "src", "pages", "home"), { recursive: true });
  await writeFile(page, '<h1 vd-text="title"></h1>', "utf8");

  try {
    const plugin = velodom({ lab: true });
    let middleware = null;
    const hotEvents = [];

    plugin.configResolved({
      build: { lib: false, ssr: false },
      command: "serve",
      mode: "development",
      root
    });
    plugin.configureServer({
      watcher: { on() {} },
      middlewares: {
        use(callback) {
          middleware = callback;
        }
      },
      ws: {
        send(event) {
          hotEvents.push(event);
        }
      }
    });
    await plugin.load.call({}, `${page}?raw`);
    const tags = plugin.transformIndexHtml.call({
      warn() {}
    }, '<!doctype html><html><head><meta charset="UTF-8"></head></html>', {
      filename: join(root, "index.html")
    });

    assert.equal(tags.length, 2);
    assert.match(tags[0].children, /__VELODOM_LAB__/);
    assert.match(tags[1].children, /mountVeloDomLab/);
    assert.match(tags[1].children, /\/@id\/velodom\/devtools/);

    const response = createResponse();

    middleware({
      method: "GET",
      url: "/__velodom_lab__/metadata"
    }, response, () => assert.fail("Lab endpoint should handle its own URL"));
    const payload = JSON.parse(response.body);

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["cache-control"], "no-store");
    assert.equal(payload.protocolVersion, 1);
    assert.equal(payload.records.length, 1);
    assert.equal(payload.records[0].file, "src/pages/home/index.html");
    assert.equal(payload.records[0].directives[0].name, "data-vd-text");
    assert.equal(response.body.includes(root.replaceAll("\\", "/")), false);
    assert.equal(hotEvents[0].event, "velodom:lab:compiler-update");
    assert.equal(hotEvents[0].data.file, "src/pages/home/index.html");

    const productionPlugin = velodom({ lab: true });

    productionPlugin.configResolved({
      build: { lib: false, ssr: false },
      command: "build",
      mode: "production",
      root
    });
    assert.equal(productionPlugin.transformIndexHtml.call({
      warn() {}
    }, "<html><head><meta charset=\"UTF-8\"></head></html>", {
      filename: join(root, "index.html")
    }), "<html><head><meta charset=\"UTF-8\"></head></html>");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

/** Creates a minimal writable response used by the middleware test. */
function createResponse() {
  return {
    body: "",
    headers: {},
    statusCode: 0,
    end(value = "") {
      this.body = value;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    }
  };
}

test("Vite Lab prunes deleted HTML and all single-file compiler records on real unlink", async () => {
  const {createServer} = await import("vite");
  const {mkdir} = await import("node:fs/promises");
  const root = await mkdtemp(join(tmpdir(), "velodom-lab-unlink-"));
  const files = ["keep.html", "remove.html", "remove.vd"];
  const folder = join(root, "src", "pages");
  await mkdir(folder, {recursive: true});
  for (const file of files) {
    await writeFile(join(folder, file), file.endsWith(".vd")
      ? '<template><h1 vd-text="title"></h1></template>'
      : '<h1 vd-text="title"></h1>');
  }
  const server = await createServer({
    root, configFile: false, logLevel: "silent",
    plugins: [velodom({lab: true})],
    server: {host: "127.0.0.1", port: 0, strictPort: true}
  });
  try {
    await server.listen();
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    const metadata = async () => (await (await fetch(origin + "/__velodom_lab__/metadata")).json()).records;
    const waitFor = async predicate => {
      for (let index = 0; index < 80; index++) {
        if (await predicate()) return;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      assert.fail("Timed out waiting for Vite watcher");
    };
    server.watcher.add(files.map(file => join(folder, file)));
    await waitFor(() => files.every(file => server.watcher.getWatched()[folder]?.includes(file)));
    for (const file of ["keep.html", "remove.html"]) {
      await server.transformRequest(`/src/pages/${file}?raw`);
    }
    await server.transformRequest("/src/pages/remove.vd");
    await server.transformRequest("/src/pages/remove.vd?vd-template");
    assert.deepEqual((await metadata()).map(record => record.file), [
      "src/pages/keep.html", "src/pages/remove.html", "src/pages/remove.vd", "src/pages/remove.vd<template>"
    ]);
    let unlinks = 0;
    server.watcher.on("unlink", () => unlinks++);
    await rm(join(folder, "remove.html"));
    await rm(join(folder, "remove.vd"));
    await waitFor(() => unlinks >= 2);
    assert.deepEqual((await metadata()).map(record => record.file), ["src/pages/keep.html"]);
    await writeFile(join(folder, "remove.html"), '<p vd-text="fresh"></p>');
    await server.transformRequest("/src/pages/remove.html?raw");
    assert.equal((await metadata()).find(record => record.file === "src/pages/remove.html").directives[0].expression, "fresh");
  } finally {
    await server.close();
    await rm(root, {recursive: true, force: true});
  }
});

test("Vite reports template warnings once with physical source locations and rejects errors in .vd queries", async () => {
  const {build} = await import("vite");
  const root = await mkdtemp(join(tmpdir(), "velodom-vite-template-warning-"));
  try {
    await writeFile(join(root, "index.html"), '<html><head><meta charset="UTF-8"></head><body><script type="module" src="/main.js"></script></body></html>');
    await writeFile(join(root, "main.js"), 'import a from "./page.html?raw"; import b from "./page.vd"; import c from "./page.vd?vd-template"; document.body.innerHTML=a+b+c;');
    await writeFile(join(root, "page.html"), '<main>\n  <input>\n</main>');
    await writeFile(join(root, "page.vd"), '<script>export function init(){}</script>\n<template>\n  <input>\n</template>');
    const warnings = [];
    await build({
      root, configFile: false, logLevel: "silent",
      plugins: [velodom({seo: false})],
      build: {
        rollupOptions: {
          onwarn(warning, handle) {
            if (warning.message.includes("VD_A11Y_CONTROL_NAME")) warnings.push(warning);
            else handle(warning);
          }
        }
      }
    });
    assert.equal(warnings.length, 2);
    const raw = warnings.find(warning => warning.id === join(root, "page.html"));
    const vd = warnings.find(warning => warning.id === join(root, "page.vd"));
    assert.equal(raw?.loc?.line, 2);
    assert.equal(raw?.loc?.column, 2);
    assert.equal(vd?.loc?.line, 3);
    assert.equal(vd?.loc?.column, 2);

    await writeFile(join(root, "main.js"), 'import template from "./page.vd?vd-template"; document.body.innerHTML=template;');
    await writeFile(join(root, "page.vd"), '<template><a href="javascript:alert(1)">bad</a></template>');
    await assert.rejects(build({
      root, configFile: false, logLevel: "silent",
      plugins: [velodom({seo: false})]
    }), /javascript|VD_SECURITY/);
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});
