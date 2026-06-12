/**
 * Publish frontend Hub package to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/hub.mjs
 */
import fse from 'fs-extra';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/frontend/packages/hub';

// ── Reusable functions ──────────────────────────────────────

async function copyHub() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/bounded-contexts/hub',
      `${PUBLISH}/src/app/domains/admin/bounded-contexts/hub`,
    ),
    fse.copy('frontend/public/i18n/hub', `${PUBLISH}/public/i18n/hub`),
  ]);
  console.log('✓ Copied hub files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyHub();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Hub package published successfully');
