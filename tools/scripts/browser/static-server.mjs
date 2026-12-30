/** Local production-fixture server shared by browser and deployment checks. */
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

/** Serves a release, optionally retaining hashed assets from the previous build. */
export async function createStaticServer(root, requestHandler = null, previousAssetsRoot = () => null) {
  const server = createServer(async (request, response) => {
    try {
      if (requestHandler && await requestHandler(request, response)) return;

      const url = new URL(request.url || "/", "http://127.0.0.1");
      const directory = typeof root === "function" ? root() : root;
      let servedFrom = directory;
      let file;
      try {
        file = await resolveStaticFile(directory, url.pathname);
      } catch (error) {
        if (!url.pathname.startsWith("/assets/")) throw error;
        servedFrom = previousAssetsRoot();
        if (!servedFrom) throw error;
        file = await resolveStaticFile(servedFrom, url.pathname);
        if (!file.startsWith(`${resolve(servedFrom, "assets")}${sep}`)) throw error;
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
export async function resolveStaticFile(root, pathname) {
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
  if (!extname(safePath) && !safePath.startsWith("assets/")) {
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

