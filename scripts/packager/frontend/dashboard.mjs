/**
 * Publish frontend Dashboard package to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/dashboard.mjs
 */
import fse from 'fs-extra';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/frontend/packages/dashboard';

// ── Reusable functions ──────────────────────────────────────

async function copyDashboard() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/bounded-contexts/dashboard',
      `${PUBLISH}/src/app/domains/admin/bounded-contexts/dashboard`,
    ),
    fse.copy('frontend/public/i18n/dashboard', `${PUBLISH}/public/i18n/dashboard`),
  ]);
  console.log('✓ Copied dashboard files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyDashboard();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Dashboard package published successfully');
