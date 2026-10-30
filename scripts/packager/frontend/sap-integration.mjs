/**
 * Publish frontend sap-integration package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/sap-integration.mjs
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
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/sap-integration';

// ── Reusable functions ──────────────────────────────────────

async function copySapIntegration() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/sap-integration',
      `${PUBLISH}/src/app/domains/admin/apps/sap-integration`,
    ),
    fse.copy('frontend/public/i18n/sap-integration', `${PUBLISH}/public/i18n/sap-integration`),
  ]);
  console.log('✓ Copied sap-integration files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copySapIntegration();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/sap-integration'],
  packageFolder: 'sap-integration',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Sap-integration package published successfully');
