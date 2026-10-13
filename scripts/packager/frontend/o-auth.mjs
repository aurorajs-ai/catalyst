/**
 * Publish frontend OAuth package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/o-auth.mjs
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/o-auth';

// ── Reusable functions ──────────────────────────────────────

async function copyOAuth() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/o-auth',
      `${PUBLISH}/src/app/domains/admin/apps/o-auth`,
    ),
    fse.copy('frontend/public/i18n/o-auth', `${PUBLISH}/public/i18n/o-auth`),
  ]);
  console.log('✓ Copied o-auth files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyOAuth();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/o-auth'],
  packageFolder: 'o-auth',
});
cleanPublish(PUBLISH);

console.log('\n🏁 OAuth package published successfully');
