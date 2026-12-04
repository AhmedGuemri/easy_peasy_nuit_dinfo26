// The whole website on one local server, starting on the landing page:
//   /            the landing page (landing/)
//   /museum/     the game, with the Musée du Futur (?salle=futur)
//   /api/guide   the Gemini guide, with the same code as the Cloud Function
//
//   npm run dev          development: landing/ as is, the game through Vite (live reload)
//   npm start            the built site (npm run build:site, then serves dist/)
//   npm run serve:site   serves dist/ as last built
// Both open http://127.0.0.1:5050/ (5000 is taken by AirPlay on macOS).
//   HOST=0.0.0.0 ...     also reachable from other devices on the same network
//   PORT=...             another port;  NO_OPEN=1  do not open the browser
// The Gemini key is read from GEMINI_API_KEY, or from functions/.secret.local
// (a line GEMINI_API_KEY=...; that file is git-ignored). GUIDE_MOCK=1 answers
// without calling Gemini, to test the interface.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dev = process.argv.includes('--dev');
const open = process.argv.includes('--open') && process.env.NO_OPEN !== '1';
/** Static files: the landing page as is in development, the built site otherwise. */
const site = join(root, dev ? 'landing' : 'dist');
const port = Number(process.env.PORT) || 5050;
const host = process.env.HOST || '127.0.0.1';

if (!dev && !existsSync(join(site, 'index.html'))) {
  console.error('dist/ is missing: run `npm run build:site` first (or `npm start`, or `npm run dev`).');
  process.exit(1);
}

function readKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  const file = join(root, 'functions', '.secret.local');
  if (!existsSync(file)) return '';
  const line = readFileSync(file, 'utf8').split('\n').find((l) => l.startsWith('GEMINI_API_KEY='));
  return line ? line.slice('GEMINI_API_KEY='.length).trim() : '';
}

const mock = process.env.GUIDE_MOCK === '1';
let answer = null;
let guideProblem = '';
if (!mock) {
  try {
    ({ answer } = await import('../functions/guide.js'));
  } catch {
    guideProblem = 'packages missing: run `npm install` (it also installs functions/)';
  }
}
const apiKey = readKey();
if (!mock && !apiKey) console.warn('No GEMINI_API_KEY: the guide will say it is not configured. Set it, or use GUIDE_MOCK=1.');

/** In development the game is served by Vite (live reload), under the same /museum/ path as the built site. */
let vite = null;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json',
};

// no-store: while testing, a reload always shows the latest version (never a cached copy).
const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};

async function guide(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Méthode non autorisée (POST attendu).' });
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 64_000) return send(res, 413, { error: 'Requête trop volumineuse.' });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return send(res, 400, { error: 'JSON invalide.' }); }
  if (mock) {
    const last = body?.messages?.at(-1)?.text ?? '';
    await new Promise((r) => setTimeout(r, 400));
    return send(res, 200, { text: `(mock, ${body?.context}) Vous avez demandé : « ${last} ».` });
  }
  if (!answer) return send(res, 503, { error: 'Le guide n’est pas installé sur ce serveur (npm install).' });
  const out = await answer(body, { apiKey, ip: req.socket.remoteAddress });
  return send(res, out.status, out.body);
}

function staticFile(req, res, url) {
  // Clean URLs, like Firebase Hosting (/museum -> /museum/index.html).
  const path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(site, path);
  if (!file.startsWith(site)) return send(res, 403, 'Forbidden', 'text/plain');
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  else if (!existsSync(file) && existsSync(file + '.html')) file += '.html';
  if (!existsSync(file)) return send(res, 404, readFileSync(join(site, '404.html')), TYPES['.html']);
  const type = TYPES[extname(file)] || 'application/octet-stream';
  // Byte ranges, like Firebase Hosting: Safari plays a video only if the server answers them.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const size = statSync(file).size;
    const start = range[1] === '' ? size - Number(range[2]) : Number(range[1]);
    const end = range[1] === '' || range[2] === '' ? size - 1 : Math.min(Number(range[2]), size - 1);
    if (!(start >= 0 && start <= end && start < size)) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, {
      'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1,
    });
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.setHeader('Accept-Ranges', 'bytes');
  send(res, 200, readFileSync(file), type);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/guide') return guide(req, res);
  if (vite && (url.pathname === '/museum' || url.pathname.startsWith('/museum/'))) {
    if (url.pathname === '/museum') {
      res.writeHead(301, { Location: '/museum/' + url.search });
      return res.end();
    }
    return vite.middlewares(req, res, () => send(res, 404, readFileSync(join(site, '404.html')), TYPES['.html']));
  }
  staticFile(req, res, url);
});

if (dev) {
  const { createServer: createVite } = await import('vite');
  vite = await createVite({
    root,
    base: '/museum/',
    appType: 'spa',
    server: { middlewareMode: true, hmr: { server } },
  });
}

server.listen(port, host, () => {
  const shown = `http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${port}/`;
  const guideState = mock ? 'mock' : guideProblem || (apiKey ? MODEL_NAME() : 'no key');
  console.log(`\n  Le Musée Oublié${dev ? ' (development)' : ''}: ${shown}`);
  console.log(`  Landing page at /, game at /museum/, guide: ${guideState}`);
  if (host === '0.0.0.0') console.log('  Also reachable from this network at http://<this computer’s IP>:' + port + '/');
  console.log('');
  if (open) openBrowser(shown);
});

function openBrowser(url) {
  const [cmd, args] =
    process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

function MODEL_NAME() {
  return process.env.GEMINI_MODEL || 'gemini-3.8-flash';
}
