// serve — a small static server for the Arcade Hall.
//
//   npm run serve          serve arcade-hall/dist/ (what `npm run build` produced)
//   npm run dev            serve the live source: the hall from arcade-hall/,
//                          canonical docs and zero-build ports straight from the
//                          repository, Vite ports from dist/ (build them once)
//
// Both modes expose the same URL layout, which mirrors the repository:
//   /                               the hall (index.html, src/, data/)
//   /bsdgames/<game>/ports/<port>/  a port, exactly where it lives in the repo
//   /bsdgames/<game>/docs/…         canonical docs (about.md, how-to-play.md, ADRs)
//   /bsdgames/<game>/media/*.txt    original-binary text captures
//   /docs/…, /arcade-hall/docs/…    root docs and the hall's own docs
//
// Options: --port N (default 8080), --host H (default 127.0.0.1), --dev

import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, readFileSync } from 'node:fs';
import { join, resolve, dirname, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HALL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(HALL, '..');
const DIST = join(HALL, 'dist');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const DEV = args.includes('--dev');
const PORT = Number(opt('--port', process.env.PORT ?? 8080));
const HOST = opt('--host', '127.0.0.1');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.wasm': 'application/wasm', '.map': 'application/json', '.glsl': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.webm': 'video/webm', '.mp4': 'video/mp4',
};

/** Resolve `rel` under `root`, refusing anything that escapes it or touches node_modules. */
function under(root, rel) {
  const p = normalize(join(root, rel));
  if (p !== root && !p.startsWith(root + sep)) return null;
  if (p.split(sep).includes('node_modules')) return null;
  return p;
}
const isFile = (p) => p && existsSync(p) && statSync(p).isFile();

// Ports that need a build are served from dist/ in dev mode.
let builtPorts = new Set();
function loadManifestPorts() {
  try {
    const m = JSON.parse(readFileSync(join(HALL, 'data', 'games.json'), 'utf8'));
    builtPorts = new Set(m.games.flatMap((g) => g.ports.filter((p) => p.needsBuild).map((p) => p.path)));
  } catch { builtPorts = new Set(); }
}

function resolveDev(urlPath) {
  const rel = urlPath.replace(/^\/+/, '');
  if (rel === '' || rel === 'index.html') return join(HALL, 'index.html');
  if (/^(src|data)\//.test(rel)) return under(HALL, rel);
  if (/^arcade-hall\/docs\//.test(rel)) return under(REPO, rel);
  if (/^docs\//.test(rel)) return under(REPO, rel);
  if (/^source-museum\//.test(rel)) return under(REPO, rel.endsWith('/') ? rel + 'index.html' : rel);
  const port = rel.match(/^(bsdgames\/[a-z]+\/ports\/[a-z0-9-]+\/)(.*)$/);
  if (port) {
    if (builtPorts.has(port[1])) {
      const built = under(DIST, rel.endsWith('/') ? rel + 'index.html' : rel);
      if (isFile(built)) return built;
      // README.md and media/ are not part of a Vite build; take them from the repo.
      if (/^(README\.md|media\/)/.test(port[2])) return under(REPO, rel);
      return built; // 404 with a hint below
    }
    return under(REPO, rel);
  }
  if (/^bsdgames\/[a-z]+\/(README\.md|docs\/|media\/)/.test(rel)) return under(REPO, rel);
  return null;
}

function resolveDist(urlPath) {
  return under(DIST, urlPath.replace(/^\/+/, ''));
}

const server = createServer((req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end('bad request'); return; }
  let file = DEV ? resolveDev(urlPath) : resolveDist(urlPath);
  if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!isFile(file)) {
    const needsBuild = DEV && [...builtPorts].some((p) => urlPath.replace(/^\//, '').startsWith(p));
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(needsBuild ? `404 — this port needs a build. Run: npm run build\n${urlPath}\n` : `404 — ${urlPath}\n`);
    if (!/favicon/.test(urlPath)) console.log(`404 ${urlPath}`);
    return;
  }
  res.writeHead(200, {
    'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'cache-control': 'no-cache',
    'x-content-type-options': 'nosniff',
  });
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(file).pipe(res);
});

if (DEV) loadManifestPorts();
else if (!existsSync(join(DIST, 'index.html'))) {
  console.error('arcade-hall/dist/ is empty — run `npm run build` first (or `npm run dev` for the live source).');
  process.exit(1);
}
server.listen(PORT, HOST, () => {
  console.log(`BSD Arcade Hall ${DEV ? '(dev: live source)' : '(dist)'} → http://${HOST}:${PORT}/`);
});
