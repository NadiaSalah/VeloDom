import assert from "node:assert/strict";
import test from "node:test";
import {
  indexFolderFiles,
  indexFolderVariants,
  indexSingleFiles,
  mapFileApiRoutes,
  mapFileMiddleware,
  mapLoaderExports,
  rebaseFiles,
  rebaseSingleFileStyles,
  resolveConventionExport
} from "../../../packages/velodom/src/adapters/resource-map.ts";

test("page files are indexed by nested folder name", () => {
  const homeLoader = () => "home";
  const postLoader = () => "post";
  const indexed = indexFolderFiles({
    "../pages/home/index.html": homeLoader,
    "../pages/posts/details/index.html": postLoader,
    "../components/card/index.html": () => "ignored"
  }, "../pages/", "/index.html");

  assert.equal(Object.getPrototypeOf(indexed), null);
  assert.equal(indexed.home, homeLoader);
  assert.equal(indexed["posts/details"], postLoader);
  assert.equal(Object.hasOwn(indexed, "card"), false);
});

test("preferred script files override backward-compatible module names", () => {
  const legacy = () => "legacy";
  const javascript = () => "javascript";
  const typescript = () => "typescript";
  const indexed = indexFolderVariants({
    "../pages/home/page.js": legacy,
    "../pages/home/script.js": javascript,
    "../pages/home/script.ts": typescript
  }, "../pages/", [
    "/script.ts",
    "/script.js",
    "/page.js"
  ]);

  assert.equal(indexed.home, typescript);
});

test("single-file modules are indexed by logical page or component name", () => {
  const aboutLoader = () => "about";
  const postLoader = () => "post";
  const indexed = indexSingleFiles({
    "../pages/about.vd": aboutLoader,
    "../pages/blog/posts/[id].vd": postLoader,
    "../components/card.vd": () => "ignored"
  }, "../pages/");

  assert.equal(Object.getPrototypeOf(indexed), null);
  assert.equal(indexed.about, aboutLoader);
  assert.equal(indexed["blog/posts/[id]"], postLoader);
  assert.equal(Object.hasOwn(indexed, "card"), false);
});

test("style files are rebased without leaking adapter paths", () => {
  const homeStyle = () => "home css";
  const rebased = rebaseFiles({
    "../pages/home/style.css": homeStyle,
    "../components/card/style.css": () => "ignored"
  }, "../pages/");

  assert.deepEqual(Object.keys(rebased), [
    "home/style.css"
  ]);
  assert.equal(rebased["home/style.css"], homeStyle);
});

test("single-file styles are rebased into folder-compatible style keys", () => {
  const aboutStyle = () => "about css";
  const rebased = rebaseSingleFileStyles({
    "../pages/about.vd": aboutStyle,
    "../components/card.vd": () => "ignored"
  }, "../pages/");

  assert.deepEqual(Object.keys(rebased), [
    "about/style.css"
  ]);
  assert.equal(rebased["about/style.css"], aboutStyle);
});

test("module export loaders derive values and allow missing manifests", async () => {
  let loads = 0;
  const files = {
    "../pages/home/index.html": async () => {
      loads += 1;

      return {
        default: "<main></main>"
      };
    }
  };
  const html = mapLoaderExports(files, "default");
  const manifests = mapLoaderExports(files, "__vdManifest");

  assert.equal(
    await html["../pages/home/index.html"](),
    "<main></main>"
  );
  assert.equal(
    await manifests["../pages/home/index.html"](),
    undefined
  );
  assert.equal(loads, 2);
});

test("optional convention exports are resolved without hidden ambiguity", () => {
  assert.equal(
    resolveConventionExport({}, "route registry"),
    undefined
  );
  assert.deepEqual(
    resolveConventionExport({
      "/src/api/routes.js": {
        "posts.getAll": {}
      }
    }, "route registry"),
    {
      "posts.getAll": {}
    }
  );
  assert.throws(
    () => resolveConventionExport({
      "/src/api/routes.js": {},
      "/src/api/routes.ts": {}
    }, "route registry"),
    /multiple route registry files/
  );
  assert.throws(
    () => resolveConventionExport({
      "/src/api/routes.js": undefined
    }, "route registry"),
    /must default-export a route registry object/
  );
});

test("nested file API handlers become route names without registering helpers", () => {
  const getPost = () => "post";
  const createPost = () => "created";
  const routes = mapFileApiRoutes({
    "/src/api/posts/get.js": getPost,
    "/src/api/posts/create.ts": createPost,
    "/src/api/posts.js": () => "helper"
  }, "/src/api/");

  assert.deepEqual(routes, {
    "posts.create": createPost,
    "posts.get": getPost
  });
  assert.equal(Object.hasOwn(routes, "posts"), false);
});

test("file API discovery rejects ambiguous and malformed handlers", () => {
  assert.throws(
    () => mapFileApiRoutes({
      "/src/api/posts/get.js": () => undefined,
      "/src/api/posts/get.ts": () => undefined
    }, "/src/api/"),
    /Multiple file API routes resolve to "posts.get"/
  );
  assert.throws(
    () => mapFileApiRoutes({
      "/src/api/posts/get.js": {}
    }, "/src/api/"),
    /must default-export a handler function/
  );
});

test("named middleware files become middleware registry entries", () => {
  const auth = () => undefined;
  const csrf = () => undefined;
  const middleware = mapFileMiddleware({
    "/src/api/middleware/auth.js": auth,
    "/src/api/middleware/security/csrf.ts": csrf
  }, "/src/api/middleware/");

  assert.deepEqual(middleware, {
    auth,
    "security.csrf": csrf
  });
});

test("single-file indexing uses the same canonical normalization, ordering and lazy identity as folder indexing", () => {
  const first = () => { throw new Error("loader must remain lazy"); };
  const last = () => "last";
  const files = {
    "/src/pages/01.vd": first,
    "/src/pages//nested/.vd": first,
    "/src/pages/nested.vd": last,
    "/src/pages/__proto__.vd": first,
    "/src/pages/.vd": last,
    "/src/components/ignored.vd": last
  };
  const folder = indexFolderFiles(files, "/src/pages/", ".vd");
  const single = indexSingleFiles(files, "/src/pages/");
  assert.deepEqual(single, folder);
  assert.equal(Object.getPrototypeOf(single), null);
  assert.deepEqual(Object.keys(single), ["01", "nested", "__proto__"]);
  assert.equal(single.nested, last);
  assert.equal(single.__proto__, first);
  assert.deepEqual(indexSingleFiles({ "/src/pages/custom.foo": first }, "/src/pages/", ".foo"),
    indexFolderFiles({ "/src/pages/custom.foo": first }, "/src/pages/", ".foo"));
});
