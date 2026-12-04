// Local test server for the built site: serves dist/ and answers /api/guide with the
// same code as the Cloud Function. Run `npm run build:site` first.
//   npm run serve:site                      http://127.0.0.1:5050 (5000 is taken by AirPlay on macOS)
//   HOST=0.0.0.0 npm run serve:site         also reachable from other devices on the same network
// The Gemini key is read from GEMINI_API_KEY, or from functions/.secret.local
// (a line GEMINI_API_KEY=...; that file is git-ignored). GUIDE_MOCK=1 answers
// without calling Gemini, to test the interface.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const port = Number(process.env.PORT) || 5050;
const host = process.env.HOST || '127.0.0.1';

function readKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  const file = join(root, 'functions', '.secret.local');
  if (!existsSync(file)) return '';
  const line = readFileSync(file, 'utf8').split('\n').find((l) => l.startsWith('GEMINI_API_KEY='));
  return line ? line.slice('GEMINI_API_KEY='.length).trim() : '';
}

const mock = process.env.GUIDE_MOCK === '1';
const { answer } = mock ? {} : await import('../functions/guide.js');
const apiKey = readKey();
if (!mock && !apiKey) console.warn('No GEMINI_API_KEY: the guide will answer 503. Set it, or use GUIDE_MOCK=1.');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json',
};

// no-store: while testing, a reload always shows the latest build (never a cached copy).
const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/guide') {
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
    const out = await answer(body, { apiKey, ip: req.socket.remoteAddress });
    return send(res, out.status, out.body);
  }
  // Static files, with Firebase-like clean URLs (/museum -> /museum/index.html).
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(dist, path);
  if (!file.startsWith(dist)) return send(res, 403, 'Forbidden', 'text/plain');
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  else if (!existsSync(file) && existsSync(file + '.html')) file += '.html';
  if (!existsSync(file)) return send(res, 404, readFileSync(join(dist, '404.html')), TYPES['.html']);
  const type = TYPES[extname(file)] || 'application/octet-stream';
  // Byte ranges, like Firebase Hosting: Safari plays a video only if the server answers them.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const size = statSync(file).size;
    let start = range[1] === '' ? size - Number(range[2]) : Number(range[1]);
    let end = range[1] === '' || range[2] === '' ? size - 1 : Math.min(Number(range[2]), size - 1);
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
}).listen(port, host, () => console.log(`Site on http://${host === '0.0.0.0' ? '<this computer’s IP>' : host}:${port}/ (guide: ${mock ? 'mock' : apiKey ? MODEL_NAME() : 'no key'})`));

function MODEL_NAME() {
  return process.env.GEMINI_MODEL || 'gemini-3.8-flash';
}
