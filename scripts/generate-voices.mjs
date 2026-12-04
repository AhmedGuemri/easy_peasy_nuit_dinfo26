// Generates Kairo's voice files with Deepgram text-to-speech: one public/audio/<line id>.mp3 per
// narrator line in src/content/narration.ts. The game plays them automatically (engine/narration.ts).
//
//   npm run voices                         new and changed lines only
//   npm run voices -- --force              every line again
//   npm run voices -- --only intro,vo_webb just these lines
//   npm run voices -- --voice aura-2-agathe-fr
//
// The key is read from DEEPGRAM_API_KEY or DEEPGRAM, in the environment or in .env (git-ignored).
// public/audio/voices.json records the text and voice of each file, so a line is generated again
// only when its text or the voice changes. French voices: aura-2-hector-fr (default), aura-2-agathe-fr.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = join(root, 'public', 'audio');
const manifestPath = join(audioDir, 'voices.json');

/* ---------- Options ---------- */
const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const force = args.includes('--force');
const only = option('only')?.split(',').map((s) => s.trim()).filter(Boolean);
const voice = option('voice') ?? process.env.KAIRO_VOICE ?? 'aura-2-hector-fr';

/* ---------- Key ---------- */
function readKey() {
  const fromEnv = process.env.DEEPGRAM_API_KEY || process.env.DEEPGRAM;
  if (fromEnv) return fromEnv.trim();
  const file = join(root, '.env');
  if (!existsSync(file)) return '';
  const m = readFileSync(file, 'utf8').match(/^\s*(?:DEEPGRAM_API_KEY|DEEPGRAM)\s*=\s*(.*)$/m);
  return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
}
const key = readKey();
if (!key) {
  console.error('No Deepgram key: set DEEPGRAM_API_KEY, or add DEEPGRAM=<key> to .env.');
  process.exit(1);
}

/* ---------- Lines ---------- */
// Node 22 strips TypeScript types on import, so the game's own narration file is the source.
const { narrationLines } = await import(pathToFileURL(join(root, 'src', 'content', 'narration.ts')).href);
const unknown = (only ?? []).filter((id) => !narrationLines[id]);
if (unknown.length) {
  console.error(`Unknown line id(s): ${unknown.join(', ')}`);
  process.exit(1);
}

mkdirSync(audioDir, { recursive: true });
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
const hash = (text) => createHash('sha1').update(`${voice}\n${text}`).digest('hex').slice(0, 12);

/** Text as it is sent to the voice: the same words, with typography the voice reads cleanly. */
const spoken = (text) => text.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

async function speak(text) {
  const url = `https://api.deepgram.com/v1/speak?model=${encodeURIComponent(voice)}&encoding=mp3`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Token ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    const body = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < 5) {
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      continue;
    }
    throw new Error(`Deepgram ${res.status}: ${body.slice(0, 300)}`);
  }
}

/* ---------- Generate ---------- */
const ids = only ?? Object.keys(narrationLines);
let made = 0;
let kept = 0;
let failed = 0;
for (const id of ids) {
  const line = narrationLines[id];
  if (line.audio) {
    console.log(`skip  ${id} (uses its own file: ${line.audio})`);
    continue;
  }
  const text = spoken(line.text);
  const file = join(audioDir, `${id}.mp3`);
  const h = hash(text);
  if (!force && !only && existsSync(file) && manifest[id]?.hash === h) {
    kept++;
    continue;
  }
  try {
    const mp3 = await speak(text);
    writeFileSync(file, mp3);
    manifest[id] = { hash: h, voice, chars: text.length };
    made++;
    console.log(`made  ${id}.mp3  ${(mp3.length / 1024).toFixed(0)} kB`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${id}: ${err.message}`);
  }
}

// Sorted, so the file only changes where a line changed.
writeFileSync(manifestPath, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n');

const orphans = readdirSync(audioDir).filter((f) => f.endsWith('.mp3') && !narrationLines[f.slice(0, -4)]);
console.log(`\n${made} generated, ${kept} unchanged, ${failed} failed (voice ${voice}).`);
if (orphans.length) console.log(`No line uses these files any more: ${orphans.join(', ')}`);
process.exit(failed ? 1 : 0);
