/** Local production-fixture server shared by browser and deployment checks. */
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

/** Serves a release, optionally retaining hashed assets from the previous build. */
export async function createStaticServer(root, {
  requestHandler, previousAssetsRoot, mountPath = "/", notFoundPage
} = {}) {
  const server = createServer(async (request, response) => {
    try {
      if (requestHandler && await requestHandler(request, response)) return;

      const url = new URL(request.url || "/", "http://127.0.0.1");
      if (!url.pathname.startsWith(mountPath)) throw new Error("Outside fixture mount");
      const pathname = "/" + url.pathname.slice(mountPath.length);
      const directory = typeof root === "function" ? root() : root;
      let servedFrom = directory;
      let file;
      try {
        file = await resolveStaticFile(directory, pathname, !notFoundPage);
      } catch (error) {
        const retained = pathname.startsWith("/assets/") && previousAssetsRoot?.();
        if (retained) {
          servedFrom = retained;
          file = await resolveStaticFile(retained, pathname);
          if (!file.startsWith(`${resolve(retained, "assets")}${sep}`)) throw error;
        } else if (notFoundPage) {
          const body = await readFile(join(directory, notFoundPage));
          response.writeHead(404, { "content-type": "text/html; charset=utf-8" }).end(body);
          return;
        } else throw error;
      }
      const source = await readFile(file);

      response.writeHead(200, {
        "content-type": getContentType(file),
        "cache-control": extname(file) === ".html" ? "no-cache"
          : file.startsWith(`${resolve(servedFrom, "assets")}${sep}`)
            ? "public, max-age=31536000, immutable" : "no-store"
      });
      response.end(source);
    } catch {
      response.writeHead(404, {
        "content-type": "text/plain; charset=utf-8"
      });
      response.end("Not found");
    }
  });

  await new Promise(resolvePromise => {
    server.listen(0, "127.0.0.1", resolvePromise);
  });
  // Browser launch failures can leave keep-alive sockets around briefly. The
  // server must never keep a completed release gate alive on its own.
  server.unref();

  const address = server.address();

  return {
    async close() {
      await new Promise((resolvePromise, rejectPromise) => {
        server.close(error => {
          if (error) {
            rejectPromise(error);
            return;
          }

          resolvePromise();
        });
        server.closeAllConnections?.();
      });
    },
    origin: `http://127.0.0.1:${address.port}`
  };
}

/** Resolves route HTML without using the SPA shell for absent static assets. */
export async function resolveStaticFile(root, pathname, spaFallback = true) {
  const safePath = decodeURIComponent(pathname)
    .replaceAll("\\", "/")
    .replace(/^\/+/, "");
  const rootPath = resolve(root);
  const candidate = resolve(root, safePath);

  if (!candidate.startsWith(`${rootPath}${sep}`) && candidate !== rootPath) {
    throw new Error("Unsafe static path");
  }

  const files = pathname.endsWith("/")
    ? [
      join(candidate, "index.html")
    ]
    : [
      candidate,
      join(candidate, "index.html")
    ];

  // A missing asset must fail as an asset, never masquerade as successful HTML.
  if (spaFallback && !extname(safePath) && !safePath.startsWith("assets/")) {
    files.push(join(root, "index.html"));
  }

  for (const file of files) {
    try {
      const info = await stat(file);

      if (info.isFile()) {
        return file;
      }
    } catch {
      // Try the next static candidate.
    }
  }

  throw new Error(`Static file not found: ${pathname}`);
}

function getContentType(file) {
  switch (extname(file)) {
    case ".css":
      return "text/css; charset=utf-8";
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".json":
      return "application/json; charset=utf-8";
    case ".png":
      return "image/png";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

