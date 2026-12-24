/*
 * Copy the dependency-free source plus single-line production bundles into a
 * static project's vendor dir.
 * Usage: node scripts/sync.mjs <target-directory>
 * Example: node scripts/sync.mjs ../gym-obsidian/public/vendor/wts-ui
 */
import { cp, mkdir, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const SOURCE = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const targetArg = process.argv[2];

if (!targetArg) {
  console.error('Usage: node scripts/sync.mjs <target-directory>');
  process.exit(2);
}

const target = path.resolve(process.cwd(), targetArg);
if (target === ROOT || target === SOURCE) {
  console.error('Refusing to sync over the wts-ui repository itself.');
  process.exit(2);
}

// Always refresh the single-line bundles before copying.
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs')], {
  cwd: ROOT,
  stdio: 'pipe',
});

async function countFiles(dir) {
  let count = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) count += await countFiles(path.join(dir, entry.name));
    else count += 1;
  }
  return count;
}

await mkdir(target, { recursive: true });
await cp(SOURCE, target, { recursive: true, force: true });
for (const file of ['wts-ui.min.css', 'wts-ui.min.js']) {
  await cp(path.join(DIST, file), path.join(target, file), { force: true });
}
const files = await countFiles(target);
console.log(`Synced ${files} files from src/ + dist/ to ${target}`);
