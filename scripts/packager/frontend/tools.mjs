/**
 * Publish frontend tools package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/tools.mjs
 *
 * Straight copy (no neutralization): the frontend tools tree imports neither `iam` nor `o-auth`.
 * Its `CustomFieldCatalogService` binding in `aurora.provider.ts` is wired by the frontend
 * installer, because `application.mjs` strips it from the scaffold.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/tools';

// ── Reusable functions ──────────────────────────────────────

async function copyTools() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/tools',
      `${PUBLISH}/src/app/domains/admin/apps/tools`,
    ),
    fse.copy('frontend/public/i18n/tools', `${PUBLISH}/public/i18n/tools`),
  ]);
  console.log('✓ Copied tools files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyTools();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/tools'],
  packageFolder: 'tools',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Tools package published successfully');
