/**
 * Publish frontend automation package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/automation.mjs
 *
 * Straight copy (no neutralization). The transition screens import the `iam` role list, which ships
 * with `identity`, a prerequisite the installer states.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/automation';

// ── Reusable functions ──────────────────────────────────────

async function copyAutomation() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/automation',
      `${PUBLISH}/src/app/domains/admin/apps/automation`,
    ),
    fse.copy('frontend/public/i18n/automation', `${PUBLISH}/public/i18n/automation`),
  ]);
  console.log('✓ Copied automation files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyAutomation();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/automation'],
  packageFolder: 'automation',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Automation package published successfully');
