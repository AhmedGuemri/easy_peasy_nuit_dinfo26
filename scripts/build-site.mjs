// Builds the whole website into dist/ for Firebase Hosting:
//   dist/                 landing page and 404 (copied as-is from landing/)
//   dist/museum/          the game at the repo root, built by Vite with base /museum/
//   dist/future/          the Musée du Futur in future/, built by Vite with base /future/
// Neither game's own files or vite.config.ts are changed: the base path and
// output folder are passed on the command line.
import { spawnSync } from 'node:child_process';
import { cpSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const run = (cwd, cmd, args) => {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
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
buildGame(join(root, 'future'), '/future/', join(dist, 'future'));
cpSync(join(root, 'landing'), dist, { recursive: true });
console.log('\nSite built in dist/: landing at /, museum at /museum/, Musée du Futur at /future/.');
