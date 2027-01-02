const { readdir, rm, stat } = require('node:fs/promises');
const path = require('node:path');

const REPORT_DIR = path.resolve('playwright-report');
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

async function removeOldEntries(dir, cutoff) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await removeOldEntries(full, cutoff);
      continue;
    }
    try {
      const info = await stat(full);
      if (info.mtimeMs < cutoff) await rm(full, { force: true });
    } catch {
      // Entry disappeared during cleanup.
    }
  }
}

/* Playwright artifacts stay at most seven days in playwright-report/. */
module.exports = async function globalSetup() {
  await removeOldEntries(REPORT_DIR, Date.now() - MAX_AGE_MS);
};
