/**
 * Publish frontend fiscal package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/fiscal.mjs
 *
 * Straight copy (no neutralization). The tax screens import the `common` country and
 * administrative-area lists, which ship with `common`, a prerequisite the installer states.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/fiscal';

// ── Reusable functions ──────────────────────────────────────

async function copyFiscal() {
  await Promise.all([
    fse.copy('frontend/src/app/domains/admin/apps/fiscal', `${PUBLISH}/src/app/domains/admin/apps/fiscal`),
    fse.copy('frontend/public/i18n/fiscal', `${PUBLISH}/public/i18n/fiscal`),
  ]);
  console.log('✓ Copied fiscal files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyFiscal();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/fiscal'],
  packageFolder: 'fiscal',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Fiscal package published successfully');
