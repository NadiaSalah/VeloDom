/** Isolated production Vite benchmark: eager nested routes vs opt-in static lazy registry. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";
import { build } from "vite";
import { createStaticServer } from "../../scripts/browser/static-server.mjs";
import { measureBuildChunks, readJavaScriptPayloads } from "../../scripts/performance/build-chunk-stats.mjs";

const workspace = fileURLToPath(new URL("../../..", import.meta.url));
const temp = await mkdtemp(join(tmpdir(), "velodom-lazy-api-"));
const output = { versions: {}, arms: {}, browser: "", cases: [] };
const cases = output.cases;
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const npmRun = args => execFileSync(npm, args, { cwd: workspace, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const spec = index => String(index).padStart(2, "0");
const marker = (index) => Array.from({ length: 8 }, (_, part) =>
  createHash("sha256").update(`velodom-handler-${index}-${part}`).digest("hex")
).join("");
const record = (arm, name) => cases.push({ arm, name, status: "pass" });
let browser;
try {
  const supplied = process.env.VELODOM_TEST_TARBALL;
  const archive = supplied ? resolve(supplied) : join(temp, JSON.parse(npmRun([
    "pack", "./packages/velodom", "--ignore-scripts", "--json", "--pack-destination", temp
  ]))[0].filename);
  output.tarballSha256 = createHash("sha256").update(await readFile(archive)).digest("hex");
  const entityArchive = join(temp, JSON.parse(npmRun([
    "pack", "./node_modules/entities", "--ignore-scripts", "--json", "--pack-destination", temp
  ]))[0].filename);
  const packedConsumer = join(temp, "installed");
  await mkdir(packedConsumer);
  await writeFile(join(packedConsumer, "package.json"), '{"private":true,"type":"module"}');
  execFileSync(npm, ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", archive, entityArchive], {
    cwd: packedConsumer, stdio: "pipe"
  });
  await symlink(join(workspace, "node_modules", "vite"), join(packedConsumer, "node_modules", "vite"), process.platform === "win32" ? "junction" : "dir");
  output.versions.velodom = JSON.parse(await readFile(join(packedConsumer, "node_modules/velodom/package.json"))).version;
  output.versions.vite = JSON.parse(await readFile(join(packedConsumer, "node_modules/vite/package.json"))).version;

  for (const arm of ["eager", "lazy"]) {
    const root = join(temp, arm);
    const lazy = arm === "lazy";
    const source = lazy ? "handlers" : "api/work";
    await mkdir(join(root, "src", source), { recursive: true });
    await mkdir(join(root, "src/api"), { recursive: true });
    await mkdir(join(root, "src/pages/home"), { recursive: true });
    await symlink(join(packedConsumer, "node_modules"), join(root, "node_modules"), process.platform === "win32" ? "junction" : "dir");
    await writeFile(join(root, "package.json"), '{"private":true,"type":"module"}');
    await writeFile(join(root, "index.html"), '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Lazy API fixture</title><body><div id="app"></div><script type="module" src="/src/main.js"></script></body></html>');
    await writeFile(join(root, "vite.config.js"), 'import {velodom} from "velodom/vite-plugin"; export default {plugins:[velodom({seo:false})]};');
    await writeFile(join(root, "src/main.js"), `import {mountVeloDom} from "velodom/vite";
      const audit = globalThis.audit ??= {eval:[],calls:[],events:[],role:"guest",allow:true};
      globalThis.app=await mountVeloDom({
        auth:{defaultProvider:"fixture",providers:{fixture:()=>({authenticated:true,roles:[audit.role]})}},
        middleware:{gate(params){audit.events.push("middleware"); if(!audit.allow)throw Error("blocked middleware"); return params;}}
      }); audit.ready=true;`);
    await writeFile(join(root, "src/api/ordinary-helper.js"), 'throw new Error("root helper evaluated unexpectedly");');
    if (lazy) await cp(join(workspace, "examples/lazy-api-delivery/lazy-handler.js"), join(root, "src/lazy-handler.js"));
    const entries = [], eagerImports = [];
    for (let i = 0; i < 64; i++) {
      const id = spec(i);
      const filename = `h${id}.js`;
      const name = `work.h${id}`;
      const relative = lazy ? `../handlers/${filename}` : `./work/${filename}`;
      await writeFile(join(root, "src", source, filename), `const audit=globalThis.audit??={eval:[],calls:[],events:[],role:"guest",allow:true}; audit.eval.push("${id}");
        const payload="${marker(i)}";
        export default async function(params,ctx){audit.calls.push({id:"${id}",params,role:ctx.session?.roles?.[0]});audit.events.push("handler");
          const response=await fetch("/api/fixture",{method:"POST",body:JSON.stringify({id:"${id}",params}),signal:ctx.signal}); if(!response.ok)throw Error("fixture failed"); await response.json();
          return {id:"${id}",payload};}`);
      eagerImports.push(`import h${id} from "${relative}";`);
      const handler = lazy ? `lazyHandler(()=>import("${relative}"))` : `h${id}`;
      entries.push(`"${name}":{ handler:${handler}${i === 1 ? ',roles:["admin"],middleware:["gate"]' : ""}}`);
    }
    const imports = lazy ? 'import {lazyHandler} from "../lazy-handler.js";' : eagerImports.join("\n");
    await writeFile(join(root, "src/api/routes.js"), imports + "\nexport default {" + entries.join(",") + "};");
    await writeFile(join(root, "src/pages/home/index.html"), `<main>
      <button id="public" vd-request="work.h00" vd-target="result" vd-auto-state>Public</button>
      <button id="protected" vd-request="work.h01" vd-target="secure" vd-auto-state>Protected</button>
      <button id="parallel" vd-request="work.h02" vd-target="parallelA" vd-auto-state>Parallel A</button>
      <button id="parallel2" vd-request="work.h02" vd-target="parallelB" vd-auto-state>Parallel B</button>
      <button id="cancel" vd-request="work.h03" vd-target="cancelled" vd-auto-state>Cancel</button>
      <button id="recover" vd-request="work.h04" vd-target="recover" vd-auto-state>Recover</button>
      <output id="result" vd-text="result?.id"></output><output id="secure" vd-text="secure?.id"></output>
      <output id="pa" vd-text="parallelA?.id"></output><output id="pb" vd-text="parallelB?.id"></output>
      <output id="err" vd-text="secureError"></output><output id="loading" vd-text="resultLoading"></output>
      <output id="recoverResult" vd-text="recover?.id"></output><output id="recoverError" vd-text="recoverError"></output>
    </main>`);
    await writeFile(join(root, "src/pages/home/script.js"), 'export const state={result:null,secure:null,parallelA:null,parallelB:null,cancelled:null,recover:null,recoverError:"",resultLoading:false,resultError:"",secureLoading:false,secureError:""};');
    await build({ root, logLevel: "silent" });
    const dist = join(root, "dist");
    const meta = JSON.parse(await readFile(join(dist, "velodom-build-meta.json")));
    const chunks = meta.chunks.filter(chunk => chunk.fileName.endsWith(".js"));
    const metrics = measureBuildChunks(chunks, await readJavaScriptPayloads(dist));
    output.arms[arm] = { initial: metrics.initial, deferred: metrics.deferred, jsChunks: chunks.length, handlerChunks: chunks.filter(c => c.modules.some(m => /src\/(?:api\/work|handlers)\/h\d+\.js/.test(m.id))).map(c => c.fileName) };
    output.arms[arm].namedModuleCount = chunks.flatMap(c => c.modules).filter(m => /src\/(?:api\/work|handlers)\/h\d+\.js/.test(m.id)).length;
    assert.equal(output.arms[arm].namedModuleCount, 64);
    const chunkFor = id => chunks.find(c => c.modules.some(m => m.id.endsWith(`/h${id}.js`)))?.fileName;
    // Browser and HTTP server measure actual cold and warm handler invocation.
    const requests = [];
    const server = await createStaticServer(dist, { requestHandler: async (req, res) => {
      if (req.url !== "/api/fixture") return false;
      let body = "";
      for await (const chunk of req) body += chunk;
      requests.push(JSON.parse(body));
      res.writeHead(200, {"content-type":"application/json"}).end('{"ok":true}');
      return true;
    }});
    try {
      browser ||= await chromium.launch({headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"], ...(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH}: {})});
      output.browser = browser.version();
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      const urlRequests = [];
      page.on("request", req => urlRequests.push(new URL(req.url()).pathname));
      await page.goto(server.origin);
      await page.waitForFunction(() => globalThis.audit?.ready);
      const startup = await page.evaluate(() => ({evals: audit.eval.length, handlerCalls: audit.calls.length}));
      assert.equal(startup.evals, lazy ? 0 : 64);
      assert.equal(startup.handlerCalls, 0);
      assert.equal(requests.length, 0);
      output.arms[arm].startup = startup;
      record(arm, "startup no handler I/O; lazy does not evaluate unused modules");
      if (lazy) {
        for (const chunk of output.arms[arm].handlerChunks) assert.equal(urlRequests.includes("/" + chunk), false);
      }

      await page.locator("#protected").click();
      await page.waitForFunction(() => document.querySelector("#err").textContent.includes("Access denied"));
      assert.equal(requests.length, 0);
      assert.equal(await page.evaluate(() => audit.calls.length), 0);
      if (lazy) assert.equal(await page.evaluate(() => audit.eval.includes("01")), false);
      record(arm, "denied static role neither invokes nor loads lazy handler");

      await page.evaluate(() => { audit.role = "admin"; audit.allow = false; });
      await page.locator("#protected").click();
      await page.waitForFunction(() => document.querySelector("#err").textContent.includes("blocked middleware"));
      assert.equal(requests.length, 0);
      if (lazy) assert.equal(await page.evaluate(() => audit.eval.includes("01")), false);
      record(arm, "middleware denial before handler evaluation");
      await page.evaluate(() => { audit.allow = true; });
      await page.locator("#protected").click();
      await page.waitForFunction(() => document.querySelector("#secure").textContent === "01");
      assert.equal(requests.length, 1);
      assert.equal(await page.evaluate(() => audit.calls.at(-1).role), "admin");
      record(arm, "authorized handler receives original session and returns HTTP result");

      const timings = [];
      for (let repeat = 0; repeat < 5; repeat++) {
        const timing = await page.evaluate(async () => {
          const before = audit.calls.length, start = performance.now();
          document.querySelector("#public").click();
          while (audit.calls.length === before || document.querySelector("#loading").textContent === "true") await new Promise(r => setTimeout(r, 0));
          return performance.now() - start;
        });
        timings.push(timing);
      }
      output.arms[arm].requestMs = {cold:timings[0],warm:timings.slice(1)};
      assert.equal(await page.locator("#result").textContent(), "00");
      assert.equal(requests.filter(item => item.id === "00").length, 5);
      record(arm, "cold and warm requests run independently with identical output");

      const prior = urlRequests.length;
      await page.evaluate(() => { document.querySelector("#parallel").click(); document.querySelector("#parallel2").click(); });
      await page.waitForFunction(() => document.querySelector("#pa").textContent === "02" && document.querySelector("#pb").textContent === "02");
      assert.equal(requests.filter(item => item.id === "02").length, 2);
      if (lazy) assert.equal(urlRequests.slice(prior).filter(path => path === "/" + chunkFor("02")).length, 1);
      record(arm, "concurrent cold requests share code but issue distinct handler calls");

      if (lazy) {
        // Native module-loader failure is not guaranteed to recover in-document.
        // The application wrapper permits retry but must not perform a write
        // until a fresh import actually succeeds.
        await page.route("**/" + chunkFor("04"), route => route.abort("failed"));
        await page.locator("#recover").click();
        await page.waitForFunction(() => document.querySelector("#recoverError").textContent.length > 0);
        assert.equal(requests.filter(item => item.id === "04").length, 0);
        assert.equal(await page.evaluate(() => audit.eval.includes("04")), false);
        await page.unroute("**/" + chunkFor("04"));
        await page.locator("#recover").click();
        await page.waitForFunction(() => document.querySelector("#recoverError").textContent.length > 0 || document.querySelector("#recoverResult").textContent === "04");
        const recovered = await page.locator("#recoverResult").textContent() === "04";
        assert.equal(requests.filter(item => item.id === "04").length, recovered ? 1 : 0);
        output.arms[arm].nativeFailedImportRecovery = recovered ? "recovered after removing network fault" : "native failure stayed cached; reload may be required";
        record(arm, "failed and retried dynamic import never invokes before successful load");
        let allowChunk;
        const held = new Promise(resolve => { allowChunk = resolve; });
        let observed;
        const arrived = new Promise(resolve => { observed = resolve; });
        await page.route("**/" + chunkFor("03"), async route => { observed(); await held; await route.continue(); });
        await page.locator("#cancel").click();
        try {
          await Promise.race([arrived, new Promise((_, reject) => setTimeout(() => reject(new Error("held handler chunk never requested")), 5000))]);
          await page.evaluate(() => app.destroy());
        } finally { allowChunk(); }
        // Import can evaluate after cancellation. It must never run its handler.
        await page.waitForFunction(() => audit.eval.includes("03"));
        assert.equal(requests.filter(item => item.id === "03").length, 0);
        assert.equal(await page.evaluate(() => audit.calls.some(call => call.id === "03")), false);
        record(arm, "destroy during import prevents cancelled write");
      }
      assert.deepEqual(errors, []);
      await page.close();
    } finally { await server.close(); }
  }
  assert.ok(output.arms.lazy.initial.bytes < output.arms.eager.initial.bytes, "lazy initial payload did not shrink");
  console.log(JSON.stringify(output, null, 2));
} finally {
  await browser?.close();
  await rm(temp, { recursive: true, force: true });
}
