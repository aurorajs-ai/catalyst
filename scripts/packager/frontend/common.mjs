/**
 * Publish frontend common package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/common.mjs
 *
 * Straight copy (no neutralization): the screens import nothing from the other bounded contexts of
 * the reference app.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/common';

// ── Reusable functions ──────────────────────────────────────

async function copyCommon() {
  await Promise.all([
    fse.copy('frontend/src/app/domains/admin/apps/common', `${PUBLISH}/src/app/domains/admin/apps/common`),
    fse.copy('frontend/public/i18n/common', `${PUBLISH}/public/i18n/common`),
  ]);
  console.log('✓ Copied common files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyCommon();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/common'],
  packageFolder: 'common',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Common package published successfully');
