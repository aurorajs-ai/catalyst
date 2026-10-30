/**
 * Publish frontend business-partner-portal package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/business-partner-portal.mjs
 *
 * Straight copy (no neutralization). The screens import the `common` country, administrative-area and
 * lang lists, the `fiscal` tax and position screens and the `tools` mailbox screens, which ship with
 * `common`, `fiscal` and `identity`: prerequisites the installer states.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/business-partner-portal';

// ── Reusable functions ──────────────────────────────────────

async function copyBusinessPartnerPortal() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/business-partner-portal',
      `${PUBLISH}/src/app/domains/admin/apps/business-partner-portal`,
    ),
    fse.copy(
      'frontend/public/i18n/business-partner-portal',
      `${PUBLISH}/public/i18n/business-partner-portal`,
    ),
  ]);
  console.log('✓ Copied business-partner-portal files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyBusinessPartnerPortal();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/business-partner-portal'],
  packageFolder: 'business-partner-portal',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Business-partner-portal package published successfully');
