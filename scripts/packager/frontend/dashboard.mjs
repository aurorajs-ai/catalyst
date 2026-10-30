/**
 * Publish frontend Dashboard package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/dashboard.mjs
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/dashboard';

// ── Reusable functions ──────────────────────────────────────

async function copyDashboard() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/dashboard',
      `${PUBLISH}/src/app/domains/admin/apps/dashboard`,
    ),
    fse.copy('frontend/public/i18n/dashboard', `${PUBLISH}/public/i18n/dashboard`),
  ]);
  console.log('✓ Copied dashboard files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyDashboard();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/dashboard'],
  packageFolder: 'dashboard',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Dashboard package published successfully');
