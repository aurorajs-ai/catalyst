/**
 * Publish frontend OAuth package to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/o-auth.mjs
 */
import fse from 'fs-extra';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/frontend/packages/o-auth';

// ── Reusable functions ──────────────────────────────────────

async function copyOAuth() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/bounded-contexts/o-auth',
      `${PUBLISH}/src/app/domains/admin/bounded-contexts/o-auth`,
    ),
    fse.copy('frontend/public/i18n/o-auth', `${PUBLISH}/public/i18n/o-auth`),
  ]);
  console.log('✓ Copied o-auth files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyOAuth();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 OAuth package published successfully');
