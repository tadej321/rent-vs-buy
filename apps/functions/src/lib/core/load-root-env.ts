import * as fs from 'node:fs';
import * as path from 'node:path';

// Loads `<repo-root>/.env` into `process.env` when running inside the Firebase
// emulator. Production deployments do not invoke this — Cloud Functions
// receive their env from the deploy manifest, not from a file in the repo.
//
// We intentionally keep a single .env at the repo root (rather than one per
// app) so developers configure local secrets once. Firebase's own emulator
// loader expects `apps/functions/.env`; this shim bridges the gap without a
// symlink or new dependency.
//
// Existing values in `process.env` win — the file never overrides a var that
// was set explicitly on the command line.

export function loadRootEnv(): void {
  if (!process.env.FUNCTIONS_EMULATOR) return;

  // dist/index.js → apps/functions/dist → apps/functions → apps → repo root
  const envPath = path.resolve(__dirname, '../../../../..', '.env');
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (!key || key in process.env) continue;
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}
