// The museum guide: one request in, one Gemini answer out.
// Used by the Cloud Function (index.js) and by the local test server (scripts/serve-site.mjs).
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { CONTEXTS } from './knowledge.js';

export const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
/**
 * Tried in order when the model before is overloaded, rate-limited or too slow: popular models
 * often answer "high demand", or hang, for a while. The lite models answer in a second or two.
 */
const FALLBACKS = (process.env.GEMINI_FALLBACKS ?? 'gemini-3.5-flash-lite,gemini-3.1-flash-lite')
  .split(',')
  .map((m) => m.trim())
  .filter((m) => m && m !== MODEL);
const RETRYABLE = new Set([429, 500, 503, 504]);
/** Time allowed to each model, then to the whole answer: the page gives up after 30 s. */
const MODEL_MS = 9_000;
const TOTAL_MS = 25_000;

const MAX_TURNS = 20;
const MAX_CHARS = 1000;
const MAX_TOTAL = 8000;

/** Best-effort limit per client address, per server instance: 20 questions a minute. */
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 20;
}

/** Checks the request body; returns { error } or { context, contents }. */
export function parseRequest(body) {
  const context = body?.context;
  if (!Object.hasOwn(CONTEXTS, context)) return { error: 'Contexte inconnu.' };
  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_TURNS) return { error: 'Messages invalides.' };
  let total = 0;
  const contents = [];
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'model') || typeof m.text !== 'string') return { error: 'Message invalide.' };
    const text = m.text.trim().slice(0, MAX_CHARS);
    if (!text) return { error: 'Message vide.' };
    total += text.length;
    contents.push({ role: m.role, parts: [{ text }] });
  }
  if (total > MAX_TOTAL) return { error: 'Conversation trop longue. Fermez et rouvrez le guide.' };
  if (contents.at(-1).role !== 'user') return { error: 'Le dernier message doit venir du visiteur.' };
  let system = CONTEXTS[context];
  if (typeof body.exhibit === 'string' && body.exhibit.length <= 120) {
    system += `\nThe visitor is currently looking at this exhibit: ${body.exhibit}.`;
  }
  return { context, contents, system };
}

let client = null;

/**
 * Answers one guide request. Returns { status, body } so any HTTP layer can send it.
 * apiKey comes from the Cloud Function secret or the local environment.
 */
export async function answer(body, { apiKey, ip = 'local' } = {}) {
  if (!apiKey) return { status: 503, body: { error: 'Le guide n’est pas configuré (clé GEMINI_API_KEY absente).' } };
  if (limited(ip)) return { status: 429, body: { error: 'Trop de questions d’un coup. Patientez une minute.' } };
  const req = parseRequest(body);
  if (req.error) return { status: 400, body: { error: req.error } };
  client ??= new GoogleGenAI({ apiKey });
  let last = null;
  const started = Date.now();
  for (const model of [MODEL, ...FALLBACKS]) {
    const left = TOTAL_MS - (Date.now() - started);
    if (left < 2_000) break;
    try {
      const res = await client.models.generateContent({
        model,
        contents: req.contents,
        config: {
          systemInstruction: req.system,
          maxOutputTokens: 700,
          temperature: 0.7,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal: AbortSignal.timeout(Math.min(MODEL_MS, left)),
        },
      });
      const text = (res.text || '').trim();
      if (!text) return { status: 502, body: { error: 'Le guide n’a rien trouvé à dire. Reformulez votre question.' } };
      return { status: 200, body: { text } };
    } catch (err) {
      const timedOut = err?.name === 'AbortError' || err?.name === 'TimeoutError';
      last = timedOut ? { status: 504 } : err;
      console.error(`Gemini error (${model}):`, timedOut ? 'too slow, next model' : `${err?.status} ${String(err?.message ?? '').slice(0, 200)}`);
      if (!RETRYABLE.has(last?.status)) break;
    }
  }
  const busy = RETRYABLE.has(last?.status);
  return {
    status: busy ? 503 : 502,
    body: { error: busy ? 'Le guide est très sollicité en ce moment. Réessayez dans un instant.' : 'Le guide est indisponible pour le moment.' },
  };
}
