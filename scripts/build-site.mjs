// Builds the whole website into dist/ for Firebase Hosting:
//   dist/                 landing page and 404 (copied as-is from landing/)
//   dist/museum/          the game at the repo root, built by Vite with base /museum/
//   dist/future/          a redirect (from landing/future/) to /museum/?salle=futur: the
//                         Musée du Futur is a room of the game, behind the Médecine wing's door
// The game's vite.config.ts is not changed: the base path and output folder are
// passed on the command line.
import { spawnSync } from 'node:child_process';
import { cpSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const run = (cwd, cmd, args) => {
  // Windows needs a shell to find npm/npx (.cmd files), and the shell does not quote arguments:
  // quote any with spaces, or a path such as D:\my folder\dist is split in two.
  const shell = process.platform === 'win32';
  const quoted = shell ? args.map((a) => (/\s/.test(a) ? `"${a}"` : a)) : args;
  const r = spawnSync(cmd, quoted, { cwd, stdio: 'inherit', shell });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
const buildGame = (dir, base, outDir) => {
  if (!existsSync(join(dir, 'node_modules'))) run(dir, 'npm', ['ci', '--no-audit', '--no-fund']);
  run(dir, 'npx', ['tsc', '--noEmit']);
  run(dir, 'npx', ['vite', 'build', '--base', base, '--outDir', outDir, '--emptyOutDir']);
  if (!existsSync(join(outDir, 'index.html'))) {
    console.error(`Build of ${dir} did not produce ${outDir}/index.html.`);
    process.exit(1);
  }
};

rmSync(dist, { recursive: true, force: true });
buildGame(root, '/museum/', join(dist, 'museum'));
// The guide's server code (functions/) has its own packages; serve:site needs them too.
if (!existsSync(join(root, 'functions', 'node_modules'))) run(join(root, 'functions'), 'npm', ['ci', '--no-audit', '--no-fund']);
cpSync(join(root, 'landing'), dist, { recursive: true });
console.log('\nSite built in dist/: landing at /, museum at /museum/, Musée du Futur at /museum/?salle=futur (and /future/).');
