/**
 * Publish frontend IAM package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/iam.mjs
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/iam';

// ── Reusable functions ──────────────────────────────────────

async function copyIam() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/iam',
      `${PUBLISH}/src/app/domains/admin/apps/iam`,
    ),
    fse.copy('frontend/public/i18n/iam', `${PUBLISH}/public/i18n/iam`),
  ]);
  console.log('✓ Copied iam files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyIam();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/iam'],
  packageFolder: 'iam',
});
cleanPublish(PUBLISH);

console.log('\n🏁 IAM package published successfully');
