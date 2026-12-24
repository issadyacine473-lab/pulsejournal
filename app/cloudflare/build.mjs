// Packs dist/ into a single Worker. Cloudflare's static assets upload needs a second,
// short-lived token that credential-injecting proxies (Claude Code cloud sessions) overwrite.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join, relative } from "node:path";

const dist = new URL("../dist/", import.meta.url).pathname;
const out = new URL("../.cloudflare/", import.meta.url).pathname;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

// public/_headers stays the single source for the security headers.
const rules = [];
for (const line of readFileSync(join(dist, "_headers"), "utf8").split("\n")) {
  if (!line.trim()) continue;
  if (/^\S/.test(line)) rules.push({ prefix: line.trim().replace(/\*$/, ""), headers: [] });
  else {
    const colon = line.indexOf(":");
    rules.at(-1).headers.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()]);
  }
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out);

const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && !f.name.startsWith("_"))
  .map((f) => join(f.parentPath, f.name))
  .sort();

const imports = [];
const entries = [];
files.forEach((file, i) => {
  const type = TYPES[extname(file)];
  if (!type) throw new Error(`No content type for ${file}`);
  const etag = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 32);
  cpSync(file, join(out, `${i}.bin`));
  imports.push(`import f${i} from "./${i}.bin";`);
  entries.push(
    `  [${JSON.stringify("/" + relative(dist, file))}, { body: f${i}, type: ${JSON.stringify(type)}, etag: '"${etag}"' }],`,
  );
});

writeFileSync(
  join(out, "worker.mjs"),
  `${imports.join("\n")}

const FILES = new Map([
${entries.join("\n")}
]);
const RULES = ${JSON.stringify(rules)};

export default {
  fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const { pathname } = new URL(request.url);
    const headers = new Headers({ "Cache-Control": "public, max-age=0, must-revalidate" });
    let file = FILES.get(pathname);
    // Client-side routes get index.html, but a missing script must not.
    if (!file && !pathname.startsWith("/assets/")) file = FILES.get("/index.html");
    for (const rule of RULES) {
      if (file ? pathname.startsWith(rule.prefix) : rule.prefix === "/") {
        for (const [name, value] of rule.headers) headers.set(name, value);
      }
    }
    if (!file) return new Response("Not found", { status: 404, headers });
    headers.set("Content-Type", file.type);
    headers.set("ETag", file.etag);
    const known = request.headers.get("If-None-Match")?.replaceAll("W/", "").split(/,\\s*/);
    if (known?.includes(file.etag)) return new Response(null, { status: 304, headers });
    return new Response(request.method === "HEAD" ? null : file.body, { headers });
  },
};
`,
);
console.log(`Packed ${files.length} files into .cloudflare/`);
