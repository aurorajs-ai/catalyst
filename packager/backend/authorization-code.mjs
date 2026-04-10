/**
 * Publish backend authorization-code package to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node packager/backend/authorization-code.mjs
 */
import fse from 'fs-extra';
import fs from 'node:fs';
import { cleanPublish, cleanSourceDirectory } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/backend/packages/authorization-code';

// ── Reusable functions ──────────────────────────────────────

async function copyAuthorizationCode() {
  await Promise.all([
    fse.copy(
      'backend/src/@api/authorization-code',
      `${PUBLISH}/backend/src/@api/authorization-code`,
    ),
    fse.copy(
      'backend/src/@app/authorization-code',
      `${PUBLISH}/backend/src/@app/authorization-code`,
    ),
  ]);
  console.log('✓ Copied authorization-code files');
}

async function copyToCLI() {
  fs.rmSync(CLI_DEST, { recursive: true, force: true });
  await fse.copy(PUBLISH, CLI_DEST);
  console.log(`✓ Copied to ${CLI_DEST}`);
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyAuthorizationCode();
await copyToCLI();
cleanPublish(PUBLISH);

console.log('\n🏁 Authorization-code package published successfully');
