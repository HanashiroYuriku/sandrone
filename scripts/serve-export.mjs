// Serves the static export in out/ the way a static host would, for a local preview and
// for the end-to-end tests. Zero dependencies. Not a production server.
// Usage: node scripts/serve-export.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const root = resolve("out");
const port = Number(process.argv[2] ?? process.env.PORT ?? 3000);

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

/** Maps a URL path to a file inside out/, like `trailingSlash: true` hosting does. */
async function resolveFile(pathname) {
  const candidate = normalize(join(root, decodeURIComponent(pathname)));
  // Never serve anything outside out/.
  if (candidate !== root && !candidate.startsWith(root + sep)) return null;
  for (const file of [candidate, join(candidate, "index.html"), `${candidate}.html`]) {
    try {
      if ((await stat(file)).isFile()) return file;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

try {
  await stat(root);
} catch {
  process.stderr.write("out/ not found. Run `npm run build:export` first.\n");
  process.exit(1);
}

createServer(async (request, response) => {
  let pathname;
  try {
    pathname = new URL(request.url ?? "/", "http://localhost").pathname;
  } catch {
    response.writeHead(400).end();
    return;
  }

  const file = await resolveFile(pathname);
  const status = file ? 200 : 404;
  const target = file ?? join(root, "404.html");
  try {
    const body = await readFile(target);
    response.writeHead(status, {
      "Content-Type": CONTENT_TYPES[extname(target)] ?? "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
}).listen(port, () => {
  process.stdout.write(`Serving out/ on http://localhost:${port}\n`);
});
